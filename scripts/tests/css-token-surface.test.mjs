// @spec:018-project-integrity-hardening#S10
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { lightConfig } from '../../packages/tokens/style-dictionary.config.mjs';
import { buildPublicStylesheetSurface } from '../lib/css-token-surface.mjs';
import { loadOrderedTokenInventory } from '../lib/token-inventory.mjs';

const publicExport = (target) => ({ target, deprecatedSince: null, replacement: null });

const publicExports = { './css': publicExport('./dist/css/tokens.css') };

const schemeContract = `
:where(:root) {
  color-scheme: light dark;
}

[data-ki-color-scheme='light'] {
  color-scheme: light;
}

[data-ki-color-scheme='dark'] {
  color-scheme: dark;
}
`;

const tokenRule = `
:root,
:where([data-ki-theme]) {
  --ki-zero: 0px;
  --ki-color: light-dark(rgb(0, 0, 0), rgb(255, 255, 255));
  --ki-shadow: 0px 1px 2px var(--ki-color);
  --ki-easing: linear;
}
`;

const stylesheet = `${schemeContract}${tokenRule}`;

const material3 = `
:root[data-ki-theme='material3'],
[data-ki-theme='material3'] {
  --ki-color: light-dark(rgb(10, 20, 30), rgb(220, 230, 240));
}
`;

const publicTokenNames = ['--ki-zero', '--ki-color', '--ki-shadow', '--ki-easing'];

const build = (css = stylesheet) =>
  buildPublicStylesheetSurface({
    packageExports: publicExports,
    publicTokenNames,
    stylesheetSources: { './css': css },
  });

const buildThemed = ({ base = stylesheet, theme = material3 } = {}) =>
  buildPublicStylesheetSurface({
    packageExports: {
      ...publicExports,
      './css/material3': publicExport('./dist/css/tokens.material3.css'),
    },
    publicTokenNames,
    stylesheetSources: { './css': base, './css/material3': theme },
  });

test('[S10] stylesheet surface resolves aliases and light-dark() in the light and dark contexts', () => {
  assert.deepEqual(build(), {
    './css': {
      contexts: {
        dark: {
          '--ki-color': 'rgb(255,255,255)',
          '--ki-easing': 'cubic-bezier(0,0,1,1)',
          '--ki-shadow': '0 1px 2px 0 rgb(255,255,255)',
          '--ki-zero': '0',
        },
        light: {
          '--ki-color': 'rgb(0,0,0)',
          '--ki-easing': 'cubic-bezier(0,0,1,1)',
          '--ki-shadow': '0 1px 2px 0 rgb(0,0,0)',
          '--ki-zero': '0',
        },
      },
      target: './dist/css/tokens.css',
    },
  });
});

test('the private backdrop defaults are excluded from the public stylesheet surface', () => {
  const withPrivateDefaults = stylesheet.replace(
    '--ki-zero: 0px;',
    '--ki-zero: 0px; --_ki-backdrop-filter-default: blur(var(--ki-zero));',
  );

  assert.deepEqual(build(withPrivateDefaults), build());
  assert.throws(
    () => build(withPrivateDefaults.replace('--_ki-backdrop-filter-default', '--_ki-unknown')),
    /unsupported declaration --_ki-unknown/u,
  );
  assert.throws(
    () => build(withPrivateDefaults.replace('blur(var(--ki-zero));', ';')),
    /unsupported declaration --_ki-backdrop-filter-default/u,
  );
});

test('the private shadow-root theme switches never enter the public stylesheet surface', () => {
  const base = `${stylesheet}
:where(:root, [data-ki-theme]) {
  --_ki-onmars: initial;
  --_ki-material3: ;
}`;
  const theme = material3.replace('}', '--_ki-onmars: ; --_ki-material3: initial; }');

  assert.deepEqual(buildThemed({ base, theme }), buildThemed());
  assert.throws(
    () => buildThemed({ base, theme: theme.replace('--_ki-onmars: ;', '--_ki-onmars: 1;') }),
    /invalid private theme switch/u,
  );
});

test('[S10] stylesheet surface resolves light-dark() inside a composite and across aliases', () => {
  const surface = build(
    stylesheet.replace(
      '--ki-shadow: 0px 1px 2px var(--ki-color);',
      '--ki-shadow: 0px 1px 2px light-dark(var(--ki-color), rgb(9, 9, 9)), 0px 2px 4px light-dark(rgb(1, 1, 1), var(--ki-color));',
    ),
  );

  assert.equal(
    surface['./css'].contexts.light['--ki-shadow'],
    '0 1px 2px 0 rgb(0,0,0),0 2px 4px 0 rgb(1,1,1)',
  );
  assert.equal(
    surface['./css'].contexts.dark['--ki-shadow'],
    '0 1px 2px 0 rgb(9,9,9),0 2px 4px 0 rgb(255,255,255)',
  );
});

// A translucent ramp variant is a colour mix of its step (spec 001 S15). The
// snapshot records effective values, and an sRGB mix of a colour with
// `transparent` is that colour at the scaled alpha: the same value an rgba()
// literal published, carried differently.
test('[S10] a colour mix of a colour with transparent publishes as the rgba() it computes to', () => {
  const surface = build(
    stylesheet.replace(
      '--ki-shadow: 0px 1px 2px var(--ki-color);',
      '--ki-step: #bc4c26;\n  --ki-shadow: 0px 1px 2px color-mix(in srgb, light-dark(var(--ki-step), rgba(10, 20, 30, 0.5)) 12%, transparent);',
    ),
  );

  assert.equal(surface['./css'].contexts.light['--ki-shadow'], '0 1px 2px 0 rgba(188,76,38,0.12)');
  assert.equal(surface['./css'].contexts.dark['--ki-shadow'], '0 1px 2px 0 rgba(10,20,30,0.06)');
});

test('[S10] any other colour mix publishes its expression unchanged', () => {
  for (const mix of [
    'color-mix(in oklch,#bc4c26 12%,transparent)',
    'color-mix(in srgb,#bc4c26 12%,#ffffff)',
  ]) {
    const surface = build(stylesheet.replace('var(--ki-color);', `${mix};`));
    assert.equal(surface['./css'].contexts.light['--ki-shadow'], `0 1px 2px 0 ${mix}`);
  }
});

test('[S10] a themed export publishes its overrides resolved over the default stylesheet', () => {
  const surface = buildThemed();

  assert.deepEqual(surface['./css/material3'], {
    contexts: {
      dark: {
        '--ki-color': 'rgb(220,230,240)',
        '--ki-easing': 'cubic-bezier(0,0,1,1)',
        // Not overridden by the theme: an alias the base declares, recomputed
        // from the theme's colour.
        '--ki-shadow': '0 1px 2px 0 rgb(220,230,240)',
        '--ki-zero': '0',
      },
      light: {
        '--ki-color': 'rgb(10,20,30)',
        '--ki-easing': 'cubic-bezier(0,0,1,1)',
        '--ki-shadow': '0 1px 2px 0 rgb(10,20,30)',
        '--ki-zero': '0',
      },
    },
    target: './dist/css/tokens.material3.css',
  });
  assert.equal(surface['./css'].contexts.dark['--ki-color'], 'rgb(255,255,255)');
});

test('[S10] a themed export cannot be published without the default stylesheet it overrides', () => {
  assert.throws(
    () =>
      buildPublicStylesheetSurface({
        packageExports: { './css/material3': publicExport('./dist/css/tokens.material3.css') },
        publicTokenNames,
        stylesheetSources: { './css/material3': material3 },
      }),
    /\.\/css\/material3 stylesheet overrides the \.\/css stylesheet, which is not exported/u,
  );
});

test('[S10] a themed export may only reassign tokens the default stylesheet declares', () => {
  assert.throws(
    () => buildThemed({ theme: material3.replace('--ki-color:', '--ki-brand-new:') }),
    /\.\/css\/material3 stylesheet declares --ki-brand-new, which the \.\/css stylesheet does not/u,
  );
});

test('[S10] a themed export must be scoped to its own theme name, on the root and on a subtree', () => {
  assert.throws(
    () => buildThemed({ theme: material3.replaceAll('material3', 'other') }),
    /must contain exactly the rule :root\[data-ki-theme='material3'\],\[data-ki-theme='material3'\]/u,
  );
  assert.throws(
    () => buildThemed({ theme: material3.replace(",\n[data-ki-theme='material3']", '') }),
    /must contain exactly the rule/u,
  );
  assert.throws(
    () => buildThemed({ theme: `${material3}\n.consumer { --ki-color: red; }` }),
    /must contain exactly the rule/u,
  );
});

test('[S10] the default stylesheet must carry the colour-scheme contract its tokens resolve from', () => {
  // Without these three rules `light-dark()` never leaves its light branch.
  assert.throws(
    () => build(tokenRule),
    /must declare, in order, :where\(:root\), \[data-ki-color-scheme='light'\], \[data-ki-color-scheme='dark'\]/u,
  );
  assert.throws(
    () => build(stylesheet.replace('color-scheme: light dark;', 'color-scheme: light;')),
    /:where\(:root\) must declare exactly color-scheme: light dark/u,
  );
  assert.throws(
    () => build(stylesheet.replace('color-scheme: dark;', 'color-scheme: light;')),
    /\[data-ki-color-scheme='dark'\] must declare exactly color-scheme: dark/u,
  );
  // One published shape: the default first, then the two forced schemes.
  const [root, light, dark] = schemeContract.trim().split('\n\n');
  assert.throws(
    () => build(`${light}\n${root}\n${dark}\n${tokenRule}`),
    /must declare, in order, :where\(:root\), \[data-ki-color-scheme='light'\], \[data-ki-color-scheme='dark'\]/u,
  );
});

test('[S10] the default colour scheme must stay at zero specificity so a host page can override it', () => {
  // `:root { color-scheme }` outranks the `html { color-scheme }` of a host
  // page whatever the order of the two stylesheets; `:where(:root)` loses to
  // it. The published default is the second and only the second.
  assert.throws(
    () => build(stylesheet.replace(':where(:root) {', ':root {')),
    /must declare, in order, :where\(:root\), \[data-ki-color-scheme='light'\], \[data-ki-color-scheme='dark'\]/u,
  );
  assert.throws(
    () => build(stylesheet.replace(':where(:root) {', 'html {')),
    /must declare, in order, :where\(:root\)/u,
  );
});

test('[S10] the default stylesheet must declare its tokens on the root and on any themed subtree', () => {
  assert.throws(
    () => build(stylesheet.replace(':root,\n:where([data-ki-theme])', ':root')),
    /must declare its tokens in one :root,:where\(\[data-ki-theme\]\) rule/u,
  );
  assert.throws(
    () => build(`${stylesheet}\n.consumer { --ki-color: red; }`),
    /contains an unsupported public rule/u,
  );
});

test('[S10] stylesheet surface rejects conditional rules: the scheme is not a media query any more', () => {
  assert.throws(
    () =>
      build(
        `${stylesheet}\n@media (prefers-color-scheme: dark) { :root { --ki-color: rgb(1, 1, 1); } }`,
      ),
    /unsupported conditional rule/u,
  );
});

test('[S10] stylesheet surface rejects a malformed light-dark()', () => {
  assert.throws(
    () =>
      build(stylesheet.replace('light-dark(rgb(0, 0, 0), rgb(255, 255, 255))', 'light-dark(red)')),
    /--ki-color contains a light-dark\(\) that does not take exactly two values/u,
  );
  assert.throws(
    () =>
      build(
        stylesheet.replace(
          'light-dark(rgb(0, 0, 0), rgb(255, 255, 255))',
          'light-dark(red, green, blue)',
        ),
      ),
    /does not take exactly two values/u,
  );
});

test('[S10] stylesheet surface rejects unresolved and cyclic public aliases', () => {
  assert.throws(
    () => build(stylesheet.replace('--ki-zero: 0px;', '--ki-zero: var(--ki-missing);')),
    /--ki-missing.*(?:missing|unresolved)|(?:missing|unresolved).*--ki-missing/iu,
  );
  assert.throws(
    () =>
      build(
        stylesheet.replace(
          '--ki-zero: 0px;',
          '--ki-zero: var(--ki-cycle);\n  --ki-cycle: var(--ki-zero);',
        ),
      ),
    /cycle/iu,
  );
});

test('[S10] stylesheet surface requires one source for every public CSS export', () => {
  assert.throws(
    () =>
      buildPublicStylesheetSurface({
        packageExports: publicExports,
        publicTokenNames: ['--ki-zero'],
        stylesheetSources: {},
      }),
    /\.\/css.*source|source.*\.\/css/iu,
  );
});

const pageContract = `
:root {
  background-color: var(--ki-color);
  font-family: var(--ki-easing);
}
`;

const buildPageContract = (css) =>
  buildPublicStylesheetSurface({
    packageExports: { ...publicExports, './css/base': publicExport('./dist/css/base.css') },
    publicTokenNames,
    stylesheetSources: { './css': stylesheet, './css/base': css },
  });

test('[S10] the page contract publishes no token contexts', () => {
  assert.deepEqual(buildPageContract(pageContract)['./css/base'], {
    pageContract: true,
    target: './dist/css/base.css',
  });
});

test('the anchor button sheet consumes public button tokens on scoped links and buttons', () => {
  const subpath = './css/anchor-button';
  const target = './css/anchor-button.css';
  const token = '--ki-button-primary-neutral-rest-bg';
  const rule = `a[href][data-ki-button="primary"] { background-color: var(${token}); }`;
  const build = (css) =>
    buildPublicStylesheetSurface({
      packageExports: { [subpath]: publicExport(target) },
      publicTokenNames: [token, '--ki-color'],
      stylesheetSources: { [subpath]: css },
    });

  const sizes = `a[href][data-ki-button][data-ki-size='md'],
    a[href][data-ki-button][data-ki-size=lg] { color: var(${token}); }`;
  const tones = `a[href][data-ki-button]:where([data-ki-tone="neutral"]),
    a[href][data-ki-button="primary"][data-ki-tone="success"] { color: var(${token}); }`;
  const excluded = `a[href][data-ki-button]:not([data-ki-button="outline"]) {
    color: var(${token});
  }`;
  assert.deepEqual(
    build(`${sizes} ${tones} ${excluded} @media (hover: hover) { ${rule} }`)[subpath],
    {
      anchorButton: true,
      attributeValues: {
        'data-ki-button': ['primary'],
        'data-ki-size': ['lg', 'md'],
        'data-ki-tone': ['neutral', 'success'],
      },
      target,
    },
  );
  const nativeButton = `button[data-ki-button="outline"]:disabled { color: var(${token}); }`;
  const buttonContract = build(`${rule} ${nativeButton}`)[subpath];
  assert.equal(buttonContract.nativeButton, true);
  assert.deepEqual(buttonContract.attributeValues['data-ki-button'], ['outline', 'primary']);
  assert.throws(() => build(`button { color: var(${token}); }`), /unscoped selector/u);
  assert.throws(() => build(`a[data-ki-button] { color: var(${token}); }`), /unscoped selector/u);
  assert.throws(() => build(rule.replace('] {', '], body {')), /unscoped selector/u);
  assert.throws(() => build(rule.replace(token, '--ki-color')), /unsupported button token/u);
  assert.throws(
    () => build(rule.replace(token, '--ki-button-unknown')),
    /unsupported button token/u,
  );
  assert.throws(() => build(rule.replace('background-color', token)), /must not publish token/u);
});

test('native control sheets record only opted-in selectors and read public tokens', () => {
  const subpath = './css/native-chip';
  const target = './css/native-chip.css';
  const token = '--ki-chip-bg';
  const rule = `input:is([type="checkbox"], [type="radio"]):checked
    + label[data-ki-chip="filter"][data-ki-size="sm"] { background-color: var(${token}); }`;
  const build = (css) =>
    buildPublicStylesheetSurface({
      packageExports: { [subpath]: publicExport(target) },
      publicTokenNames: [token],
      stylesheetSources: { [subpath]: css },
    });

  const wrapper = 'span[data-ki-chip-filter] { position: relative; }';
  assert.deepEqual(build(`${rule} ${wrapper}`)[subpath], {
    target,
    nativeControls: true,
    attributeValues: {
      'data-ki-chip': ['filter'],
      'data-ki-chip-filter': [],
      'data-ki-size': ['sm'],
    },
  });
  assert.throws(() => build(rule.replace('] {', '], label {')), /unscoped selector/u);
  assert.throws(() => build(rule.replace(token, '--ki-unknown')), /reads unknown token/u);
  assert.throws(() => build(rule.replace('background-color', token)), /must not publish token/u);
});

test('the published native choices stylesheet reads only public tokens', async () => {
  const subpath = './css/native-choices';
  const target = './css/native-choices.css';
  const tokenPackage = new URL('../../packages/tokens/', import.meta.url);
  const [inventory, css] = await Promise.all([
    loadOrderedTokenInventory({
      workspaceRoot: fileURLToPath(new URL('../../', import.meta.url)),
      tokenPackageRoot: fileURLToPath(tokenPackage),
      configurations: [
        { id: 'onmars-light', theme: 'onmars', scheme: 'light', config: lightConfig },
      ],
    }),
    readFile(new URL(target, tokenPackage), 'utf8'),
  ]);

  const surface = buildPublicStylesheetSurface({
    packageExports: { [subpath]: publicExport(target) },
    publicTokenNames: inventory.publicTokens.map(({ cssName }) => cssName),
    stylesheetSources: { [subpath]: css },
  });
  assert.equal(surface[subpath].nativeControls, true);
});

test('[S10] the page contract may only consume public tokens', () => {
  assert.throws(
    () =>
      buildPageContract(pageContract.replace('font-family: var(--ki-easing);', '--ki-new: 1px;')),
    /must not publish token --ki-new/u,
  );
  assert.throws(
    () => buildPageContract(pageContract.replace('var(--ki-color);', '#ffffff;')),
    /declares the hardcoded value background-color: #ffffff/u,
  );
  assert.throws(
    () => buildPageContract(pageContract.replace('var(--ki-color);', 'var(--private);')),
    /references non-public custom property --private/u,
  );
});

test('[S10] the page contract must not redeclare the colour scheme the token stylesheet owns', () => {
  // Loaded after the tokens, a `:root { color-scheme }` here ties with
  // `[data-ki-color-scheme]` on the root and wins by order: it would silently
  // undo a forced scheme.
  assert.throws(
    () =>
      buildPageContract(
        pageContract.replace('font-family: var(--ki-easing);', 'color-scheme: light dark;'),
      ),
    /declares the hardcoded value color-scheme: light dark/u,
  );
});

// Spec 001 S17: before its elements register, the page contract lays them out
// as blocks so their items do not run together. It is layout, not paint: one
// zero-specificity rule over Kimen tags that have not registered, declaring
// display: block and nothing else.
const preRegistration =
  ':where(ki-segment, ki-radio):where(:not(:defined)) {\n  display: block;\n}\n';

test('[S10] the page contract may lay out unregistered Kimen elements as blocks', () => {
  assert.deepEqual(buildPageContract(`${pageContract}${preRegistration}`)['./css/base'], {
    pageContract: true,
    target: './dist/css/base.css',
  });
});

test('[S10] the pre-registration rule declares display: block on unregistered Kimen tags only', () => {
  for (const [rule, message] of [
    [preRegistration.replace('display: block', 'display: flex'), /display: flex/u],
    [preRegistration.replace('display: block;', 'display: block;\n  color: red;'), /color: red/u],
    [preRegistration.replace('ki-radio', 'my-radio'), /display: block/u],
    [preRegistration.replace(':where(:not(:defined))', ':not(:defined)'), /display: block/u],
    [preRegistration.replace(':where(:not(:defined))', ''), /display: block/u],
  ]) {
    assert.throws(
      () => buildPageContract(`${pageContract}${rule}`),
      message,
      `rejects ${JSON.stringify(rule)}`,
    );
  }
});

// Spec 001 S19: the content a closed overlay also hides once registered is
// hidden before it registers. One zero-specificity `display: none` rule over
// Kimen tags that are not yet defined and hydrated, nothing else.
const closedOverlay =
  ':where(ki-menu, ki-dialog):where(:is(:not(:defined), :not(.hydrated))):where(:not([open])) {\n  display: none;\n}\n';
const closedChildren =
  ':where(ki-details):where(:is(:not(:defined), :not(.hydrated))):where(:not([open])) > :where(:not([slot="summary"])) {\n  display: none;\n}\n';

test('[S10] the page contract may hide closed overlay content on unregistered Kimen tags', () => {
  for (const rule of [closedOverlay, closedChildren]) {
    assert.deepEqual(buildPageContract(`${pageContract}${rule}`)['./css/base'], {
      pageContract: true,
      target: './dist/css/base.css',
    });
  }
});

test('[S10] the closed overlay rule declares display: none on unregistered Kimen tags only', () => {
  for (const [rule, message] of [
    [closedOverlay.replace('display: none', 'visibility: hidden'), /visibility: hidden/u],
    [closedOverlay.replace('display: none;', 'display: none;\n  color: red;'), /color: red/u],
    [closedOverlay.replace('ki-menu', 'my-menu'), /display: none/u],
    [closedOverlay.replace(':where(:is(:not(:defined), :not(.hydrated)))', ''), /display: none/u],
    [
      closedOverlay.replace(':where(:is(:not(:defined), :not(.hydrated)))', ':not(:defined)'),
      /display: none/u,
    ],
    [closedChildren.replace(':where(:not([slot="summary"]))', 'p'), /display: none/u],
  ]) {
    assert.throws(
      () => buildPageContract(`${pageContract}${rule}`),
      message,
      `rejects ${JSON.stringify(rule)}`,
    );
  }
});

test('the page contract permits square layout for pending standalone avatars only', () => {
  const pending =
    ':where(ki-avatar:is(:not(:defined), :not(.hydrated)):not([hidden], ki-avatar-group > ki-avatar))';
  const layout =
    '{ display: inline-flex; flex: none; vertical-align: middle; inline-size: var(--ki-avatar-md-size); }';
  assert.deepEqual(buildPageContract(`${pageContract}${pending} ${layout}`)['./css/base'], {
    pageContract: true,
    target: './dist/css/base.css',
  });
  assert.throws(
    () => buildPageContract(`${pageContract}:where(ki-avatar) ${layout}`),
    /display: inline-flex/u,
  );
  assert.throws(
    () => buildPageContract(`${pageContract}${pending} { inline-size: 40px; }`),
    /inline-size: 40px/u,
  );
});

test('the page contract permits the confirmation details grid as scoped layout', () => {
  const grid =
    ':where(ki-confirmation > dl:has(> dt)) { display: grid; grid-template-columns: fit-content(50%) minmax(0, 1fr); }';
  assert.deepEqual(buildPageContract(`${pageContract}${grid}`)['./css/base'], {
    pageContract: true,
    target: './dist/css/base.css',
  });
  assert.throws(
    () => buildPageContract(`${pageContract}${grid.replace('ki-confirmation', 'ki-card')}`),
    /display: grid/u,
  );
  assert.throws(
    () =>
      buildPageContract(
        `${pageContract}${grid.replace('display: grid;', 'display: grid; color: red;')}`,
      ),
    /color: red/u,
  );
});

test('the page contract permits font inheritance for headings in the authored card link', () => {
  const heading = ':where(ki-card > a[slot="header"]) :where(h1, h2, h3, h4, h5, h6)';
  assert.deepEqual(
    buildPageContract(`${pageContract}${heading} { font: inherit; }`)['./css/base'],
    {
      pageContract: true,
      target: './dist/css/base.css',
    },
  );
  assert.throws(
    () => buildPageContract(`${pageContract}${heading} { font: 2rem serif; }`),
    /declares the hardcoded value font: 2rem serif/u,
  );
  assert.throws(
    () => buildPageContract(`${pageContract}:where(h3) { font: inherit; }`),
    /declares the hardcoded value font: inherit/u,
  );
});

// Modes (specs 043/044): each mode is a media-query block and a declaration
// rule with the same declarations, after the token rule, in contract order.
// Every declaration is important and re-points a token to its mode value, a
// token the token rule declares like any other.
const modeTokenRule = `
:root,
:where([data-ki-theme]) {
  --ki-zero: 0px;
  --ki-color: light-dark(rgb(0, 0, 0), rgb(255, 255, 255));
  --ki-shadow: 0px 1px 2px var(--ki-color);
  --ki-easing: linear;
  --ki-reduced-transparency-zero: 1px;
  --ki-contrast-more-color: rgb(9, 9, 9);
}
`;
const modeStylesheet = `${schemeContract}${modeTokenRule}`;
const modeBlocks = (activation, media, declarations) => `
@media ${media} {
  :root,
  :where([data-ki-theme]) {
    ${declarations}
  }
}

:root:where(${activation}),
:where([data-ki-theme]:is(${activation})),
:where(:is(:root, [data-ki-theme]):is(${activation}) [data-ki-theme]) {
  ${declarations}
}
`;
const TRANSPARENCY = [
  "[data-ki-transparency='reduce'], [data-ki-contrast='more']",
  '(prefers-reduced-transparency: reduce), (prefers-contrast: more)',
];
const CONTRAST = ["[data-ki-contrast='more']", '(prefers-contrast: more)'];
const TRANSPARENT_ZERO = '--ki-zero: var(--ki-reduced-transparency-zero) !important;';
const CONTRASTED_COLOR = '--ki-color: var(--ki-contrast-more-color) !important;';
const withModes = `${modeStylesheet}${modeBlocks(...TRANSPARENCY, TRANSPARENT_ZERO)}${modeBlocks(...CONTRAST, CONTRASTED_COLOR)}`;

test('[S10] a stylesheet publishes each mode as its own context, more contrast over reduced transparency', () => {
  const { contexts } = build(withModes)['./css'];
  assert.deepEqual(Object.keys(contexts).sort(), [
    'contrast-more/dark',
    'contrast-more/light',
    'dark',
    'light',
    'reduced-transparency/dark',
    'reduced-transparency/light',
  ]);
  assert.equal(contexts.light['--ki-zero'], '0');
  assert.equal(contexts['reduced-transparency/light']['--ki-zero'], '1px');
  assert.equal(contexts['reduced-transparency/light']['--ki-color'], 'rgb(0,0,0)');
  assert.equal(contexts['contrast-more/dark']['--ki-zero'], '1px');
  assert.equal(contexts['contrast-more/dark']['--ki-color'], 'rgb(9,9,9)');
  assert.equal(contexts['contrast-more/dark']['--ki-shadow'], '0 1px 2px 0 rgb(9,9,9)');
});

test('[S10] a mode applies over a themed export, which chooses its mode values through the mode tokens', () => {
  const { contexts } = buildThemed({ base: withModes })['./css/material3'];
  assert.equal(contexts.light['--ki-color'], 'rgb(10,20,30)');
  assert.equal(contexts['reduced-transparency/light']['--ki-color'], 'rgb(10,20,30)');
  assert.equal(contexts['reduced-transparency/light']['--ki-zero'], '1px');
  // The theme sets --ki-color, and the mode still re-points it.
  assert.equal(contexts['contrast-more/light']['--ki-color'], 'rgb(9,9,9)');

  const ownValue = material3.replace('}', '  --ki-contrast-more-color: rgb(7, 7, 7);\n}');
  const themed = buildThemed({ base: withModes, theme: ownValue })['./css/material3'];
  assert.equal(themed.contexts['contrast-more/light']['--ki-color'], 'rgb(7,7,7)');
});

test('[S10] a themed export is one rule: its mode values are overrides, never a mode block', () => {
  assert.throws(
    () =>
      buildThemed({
        base: withModes,
        theme: `${material3}${modeBlocks(...CONTRAST, CONTRASTED_COLOR)}`,
      }),
    /must contain exactly the rule :root\[data-ki-theme='material3'\],\[data-ki-theme='material3'\]/u,
  );
});

test('[S10] a mode re-points each token to its declared mode value with !important, and nothing else is important', () => {
  assert.throws(
    () =>
      build(`${modeStylesheet}${modeBlocks(...CONTRAST, '--ki-color: rgb(9, 9, 9) !important;')}`),
    /must re-point --ki-color to its declared mode value --ki-contrast-more-color/u,
  );
  assert.throws(
    () =>
      build(
        `${modeStylesheet}${modeBlocks(...CONTRAST, '--ki-zero: var(--ki-contrast-more-zero) !important;')}`,
      ),
    /must re-point --ki-zero to its declared mode value --ki-contrast-more-zero/u,
  );
  assert.throws(
    () =>
      build(
        `${modeStylesheet}${modeBlocks(...CONTRAST, '--ki-color: var(--ki-contrast-more-color);')}`,
      ),
    /declares --ki-color without !important/u,
  );
  assert.throws(
    () => build(modeStylesheet.replace('--ki-zero: 0px;', '--ki-zero: 0px !important;')),
    /declares --ki-zero with !important/u,
  );
});

test('[S10] a mode must declare the same tokens under its preference and under its declaration', () => {
  const tokens = modeStylesheet.replace(
    '--ki-contrast-more-color: rgb(9, 9, 9);',
    '--ki-contrast-more-color: rgb(9, 9, 9);\n  --ki-contrast-more-zero: 2px;',
  );
  // The declaration rule is the last block: change it, not the preference block.
  const blocks = modeBlocks(...CONTRAST, CONTRASTED_COLOR);
  const at = blocks.lastIndexOf(CONTRASTED_COLOR);
  const diverging = `${blocks.slice(0, at)}--ki-zero: var(--ki-contrast-more-zero) !important;${blocks.slice(at + CONTRASTED_COLOR.length)}`;
  assert.throws(
    () => build(`${tokens}${diverging}`),
    /declares different tokens under its preference and its declaration/u,
  );
});

test('[S10] modes follow the token rule in contract order, each with its exact selectors', () => {
  const reversed = `${modeStylesheet}${modeBlocks(...CONTRAST, CONTRASTED_COLOR)}${modeBlocks(...TRANSPARENCY, TRANSPARENT_ZERO)}`;
  assert.throws(
    () => build(reversed),
    /contains an unsupported public rule|unsupported conditional rule/u,
  );
  const compound = withModes.replace(
    ":is([data-ki-contrast='more']) [data-ki-theme])",
    ":is([data-ki-contrast='more'])[data-ki-theme])",
  );
  assert.throws(() => build(compound), /contains an unsupported public rule/u);
  assert.throws(
    () =>
      build(
        `${modeStylesheet}${modeBlocks(...CONTRAST, '--ki-unknown: var(--ki-contrast-more-unknown) !important;')}`,
      ),
    /declares --ki-unknown, which the token rule does not/u,
  );
});

// Density (spec 045): the document-inherited tokens in one :root rule after
// the token rule, then one rule per level, published as the compact and touch
// contexts (touch: 045 Amendment A1).
const densityRules = `
:root {
  --ki-zero: 0px;
}

[data-ki-density='compact'] {
  --ki-zero: -8px;
}

[data-ki-density='touch'] {
  --ki-zero: 4px;
}

[data-ki-density='default'] {
  --ki-zero: 0px;
}
`;
const densityTokenRule = tokenRule.replace('  --ki-zero: 0px;\n', '');
const withDensity = `${schemeContract}${densityTokenRule}${densityRules}`;

test('[S10] document-inherited tokens and density levels publish the compact and touch contexts', () => {
  const { contexts } = build(withDensity)['./css'];
  assert.deepEqual(Object.keys(contexts).sort(), [
    'compact/dark',
    'compact/light',
    'dark',
    'light',
    'touch/dark',
    'touch/light',
  ]);
  assert.equal(contexts.light['--ki-zero'], '0');
  assert.equal(contexts['compact/light']['--ki-zero'], '-8px');
  assert.equal(contexts['compact/dark']['--ki-color'], 'rgb(255,255,255)');
  assert.equal(contexts['touch/light']['--ki-zero'], '4px');
});

test('[S10] a themed export publishes the compact contexts of the default stylesheet', () => {
  const { contexts } = buildThemed({ base: withDensity })['./css/material3'];
  assert.equal(contexts['compact/light']['--ki-zero'], '-8px');
  assert.equal(contexts['compact/light']['--ki-color'], 'rgb(10,20,30)');
});

test('[S10] density rules may only reassign document-inherited tokens, and default must restore them', () => {
  assert.throws(
    () =>
      build(
        withDensity.replace(
          "[data-ki-density='compact'] {\n  --ki-zero: -8px;",
          "[data-ki-density='compact'] {\n  --ki-color: rgb(1, 1, 1);",
        ),
      ),
    /density compact reassigns --ki-color, which is not inherited from the document/u,
  );
  assert.throws(
    () =>
      build(
        withDensity.replace(
          "[data-ki-density='default'] {\n  --ki-zero: 0px;",
          "[data-ki-density='default'] {\n  --ki-zero: 1px;",
        ),
      ),
    /density default must restore every inherited token/u,
  );
  assert.throws(
    () => build(`${schemeContract}${tokenRule}${densityRules}`),
    /declares --ki-zero both on its theme roots and as inherited from the document/u,
  );
});

// Spec 166: the core and the per-tag sheets beside the default stylesheet.
// (@spec:166-tokens-core-and-component-sheets is carried by
// scripts/tests/token-sheets.test.mjs; these pin the surface builder.)
const splitExports = {
  ...publicExports,
  './css/core': publicExport('./dist/css/core.css'),
  './css/ki-*': publicExport('./dist/css/ki-*.css'),
};
const coreSheet = `${schemeContract}
:root,
:where([data-ki-theme]) {
  --ki-zero: 0px;
  --ki-color: light-dark(rgb(0, 0, 0), rgb(255, 255, 255));
}
`;
const shadowSheet = `
:where(:root),
:where([data-ki-theme]) {
  --ki-shadow: 0px 1px 2px var(--ki-color);
}
`;
const buildSplit = ({
  core = coreSheet,
  sheets = { 'ki-card': shadowSheet, 'ki-option': '' },
} = {}) =>
  buildPublicStylesheetSurface({
    packageExports: splitExports,
    publicTokenNames,
    stylesheetSources: { './css': stylesheet, './css/core': core, './css/ki-*': sheets },
  });

test('the core publishes the contexts of the tokens it declares, the tag sheets their token lists', () => {
  const surface = buildSplit();
  assert.deepEqual(surface['./css/core'].contexts.light, {
    '--ki-color': 'rgb(0,0,0)',
    '--ki-zero': '0',
  });
  assert.deepEqual(surface['./css/ki-*'], {
    target: './dist/css/ki-*.css',
    sheets: { 'ki-card': { tokens: ['--ki-shadow'] }, 'ki-option': { tokens: [] } },
  });
});

test('a split declaration that differs from the default stylesheet is rejected', () => {
  assert.throws(
    () => buildSplit({ core: coreSheet.replace('--ki-zero: 0px', '--ki-zero: 1px') }),
    /--ki-zero: 1px, which the \.\/css stylesheet does not/u,
  );
  assert.throws(
    () => buildSplit({ sheets: { 'ki-card': shadowSheet.replace('2px', '3px') } }),
    /--ki-shadow/u,
  );
});

test('a tag sheet must declare at zero specificity and resolve over the core alone', () => {
  assert.throws(
    () => buildSplit({ sheets: { 'ki-card': shadowSheet.replaceAll(':where(:root)', ':root') } }),
    /must declare its tokens in one :where\(:root\),:where\(\[data-ki-theme\]\) rule first/u,
  );
  assert.throws(
    () =>
      buildSplit({
        core: coreSheet.replace(
          '  --ki-color: light-dark(rgb(0, 0, 0), rgb(255, 255, 255));\n',
          '',
        ),
      }),
    /references missing custom property --ki-color/u,
  );
});

test('a pattern export resolves to its files, keyed by the expanded subpath', async () => {
  const { stylesheetPatternFiles } = await import('../lib/css-token-surface.mjs');
  assert.deepEqual(
    stylesheetPatternFiles('./css/ki-*', './dist/css/ki-*.css', [
      'ki-card.css',
      'core.css',
      'ki-.css',
      'ki-button.css',
      'tokens.css',
    ]),
    [
      ['ki-button', 'ki-button.css'],
      ['ki-card', 'ki-card.css'],
    ],
  );
});
