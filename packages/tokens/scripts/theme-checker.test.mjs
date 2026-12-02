// @spec:171-theme-checker
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { checkTheme } from '../theme-checker/check-theme.mjs';
import { checkOnmars } from '../theme-checker/onmars.mjs';
import { packThemeCheckerData } from './generate-theme-checker-data.mjs';
import { onmarsInventory } from './onmars-inventory.mjs';

const filePath = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const fixture = filePath('./fixtures/theme-mistakes.css');
const findings = () => checkTheme(readFileSync(fixture, 'utf8'), { file: fixture });
const manifest = JSON.parse(readFileSync(filePath('../package.json'), 'utf8'));
const runCli = (nodeArgs, args) =>
  spawnSync(
    process.execPath,
    [...nodeArgs, filePath(`../${manifest.bin['kimen-tokens']}`), ...args],
    {
      encoding: 'utf8',
    },
  );
const cli = (...args) => runCli([], args);

test('S1: an unknown name gets the unprefixed public token and a source location', () => {
  assert.deepEqual(findings()[0], {
    code: 'unknown-token',
    severity: 'error',
    file: fixture,
    line: 3,
    column: 3,
    token: '--ki-switch-md-track-width',
    fix: 'Did you mean --ki-switch-track-width?',
  });
  const [typo] = checkTheme(':root { --ki-button-label-paddding-inline: 1px }');
  assert.match(typo.fix, /--ki-button-label-padding-inline/u);
});

test('S2: bare zero suggests an explicit length while CSS functions and sizing keywords pass', () => {
  assert.equal(findings()[1].code, 'unitless-dimension');
  assert.equal(findings()[1].fix, 'Add a length unit, for example 0px.');
  assert.deepEqual(
    checkTheme(`:root {
      --ki-button-md-height: auto;
      --ki-button-label-padding-inline: calc(2 * 1em);
      --ki-button-padding-block: 0em;
      --ki-button-md-padding-inline: 1em 2em;
      --ki-switch-track-width: var(--size, clamp(1px, 50%, 3rem));
    }`),
    [],
  );
});

test('S20: line-height fixes use the paired font size or a rem example and explain row sizing', () => {
  const pairs = [
    ['--ki-typography-line-height-body-1', '--ki-typography-size-body-1'],
    ['--ki-font-line-height-body-1', '--ki-font-size-body-1'],
    ['--ki-switch-label-line-height', '--ki-switch-label-font-size'],
    ['--ki-alert-message-line-height', null],
    ['--ki-font-line-height-para', null],
    ['--ki-typography-line-height-para', null],
  ];
  for (const [name, size] of pairs) {
    const [finding] = checkTheme(`:root { ${name}: 1.5 }`);
    const example = size ? `calc(1.5 * var(${size}))` : '1.5rem';
    assert.equal(finding.code, 'unitless-dimension', name);
    assert.ok(finding.fix.includes(example), finding.fix);
    assert.ok(
      finding.fix.includes('Kimen line heights are lengths; components also size rows with them.'),
      finding.fix,
    );
    assert.deepEqual(checkTheme(`:root { ${name}: ${example} }`), []);
  }
});

test('S21: a bare letter-spacing value gets the default em unit', () => {
  const [finding] = checkTheme(':root { --ki-font-letter-spacing-spaced-out: 0.02 }');
  assert.equal(finding.code, 'unitless-dimension');
  assert.equal(finding.severity, 'error');
  assert.match(finding.fix, /0\.02em\b/u);
});

test('other dimension fixes follow the default unit through aliases, with 0px for any bare zero', () => {
  const css = `:root {
    --ki-button-md-padding-inline: 2;
    --ki-button-border-width: 2;
    --ki-switch-label-font-size: 2;
    --ki-font-letter-spacing-spaced-out: -0;
    --ki-typography-line-height-body-1: 0.0;
  }`;
  assert.deepEqual(
    checkTheme(css).map(({ code, fix }) => [code, fix]),
    ['2rem', '2px', '2rem', '0px', '0px'].map((example) => [
      'unitless-dimension',
      `Add a length unit, for example ${example}.`,
    ]),
  );
});

test('S3: only unread component tokens yield warnings and the check succeeds', () => {
  const warningFile = filePath('./fixtures/theme-warning.css');
  const data = packThemeCheckerData({
    modes: [],
    tokens: [
      ['surface-warning-high-em', 1],
      ['color-gray-800', 1],
      ['example-bg', 5],
    ],
  });
  // The shipped inventory has no unread tokens. Substitute a fixture inventory
  // so this test still checks the installed CLI's warnings-only exit status.
  const inventoryUrl = new URL('../dist/theme-checker-data.mjs', import.meta.url).href;
  const preload = `import { registerHooks } from 'node:module';
    registerHooks({
      load(url, context, nextLoad) {
        if (url !== ${JSON.stringify(inventoryUrl)}) return nextLoad(url, context);
        return { format: 'module', source: ${JSON.stringify(`export default '${data}';`)}, shortCircuit: true };
      },
    });`;
  const result = runCli(
    ['--import', `data:text/javascript,${encodeURIComponent(preload)}`],
    ['check-theme', '--json', warningFile],
  );
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    JSON.parse(result.stdout).map(({ code, severity, token }) => [code, severity, token]),
    [['unread-token', 'warning', '--ki-example-bg']],
  );
});

test('S4: active preference overrides suggest the mode-value token that wins', () => {
  assert.equal(findings().at(-1).code, 'mode-token');
  assert.match(findings().at(-1).fix, /--ki-contrast-more-text-supporting/u);
  const css = `@layer theme {
    :root[data-ki-contrast="more"] {
      & .panel {
        --ki-text-supporting: black;
        --ki-contrast-more-text-supporting: black;
      }
    }
    [data-ki-theme][data-ki-transparency="reduce"] { --ki-surface-primary-tint: black; }
    :root[data-ki-contrast="less"] { --ki-text-supporting: black; }
  }`;
  assert.deepEqual(
    checkTheme(css).map(({ code, fix }) => [code, fix]),
    [
      ['mode-token', 'Set --ki-contrast-more-text-supporting instead.'],
      ['mode-token', 'Set --ki-reduced-transparency-surface-primary-tint instead.'],
    ],
  );
});

test('S5: Material 3 checks clean, errors and warnings', () => {
  const file = filePath('../dist/css/tokens.material3.css');
  const css = readFileSync(file, 'utf8');
  const result = cli('check-theme', file, '--json');
  assert.equal(result.status, 0, result.stderr);
  const findings = JSON.parse(result.stdout);
  const unreadTokens = JSON.parse(
    readFileSync(filePath('./fixtures/material3-unread-tokens.json'), 'utf8'),
  );
  assert.deepEqual(unreadTokens, []);
  assert.deepEqual(findings, unreadTokens);
  assert.deepEqual(checkTheme(`${css}\n/* Theme notes */`, { file }), findings);
});

test('the Orbit stylesheet checks clean', () => {
  const file = filePath('../dist/css/tokens.orbit.css');
  const css = readFileSync(file, 'utf8');
  assert.deepEqual(checkTheme(css, { file }), []);
});

test('S7: unused palette and primitive overrides and a component alias target produce no warnings', () => {
  assert.deepEqual(
    checkTheme(`:root {
      --ki-color-brand-400: #333;
      --ki-color-gray-800: #333;
      --ki-dialog-bg-start: #333;
    }`),
    [],
  );
});

test('S8: kimen-tokens is the only installed command', () => {
  assert.deepEqual(Object.keys(manifest.bin), ['kimen-tokens']);
});

test('S9: color tokens accept CSS colors and substitutions and reject incompatible literals', () => {
  for (const value of [
    'red',
    'transparent',
    'currentColor',
    'CanvasText',
    '#1234',
    'rgb(0 0 0 / 50%)',
    'hsl(60 100% 50%)',
    'hwb(60 0% 0%)',
    'lab(50% 20 30)',
    'lch(50% 20 30)',
    'oklab(.5 .1 .1)',
    'oklch(.5 .1 30)',
    'color(display-p3 1 0 0)',
    'color-mix(in oklab, red, blue)',
    'light-dark(black, white)',
    'rgb(from red r g b)',
    'var(--brand, red)',
    'env(--brand, red)',
    'attr(data-brand type(<color>), red)',
    'inherit',
    'initial',
    'unset',
    'revert',
    'revert-layer',
  ]) {
    assert.deepEqual(checkTheme(`:root { --ki-text-supporting: ${value}; }`), [], value);
  }

  for (const value of ['"red"', '0', '1px', '50%', 'url(red)', 'URL("red")', 'src("red")', '']) {
    const findings = checkTheme(`:root { --ki-text-supporting: ${value}; }`);
    assert.deepEqual(
      findings.map(({ code, severity, token }) => [code, severity, token]),
      [['type-mismatch', 'error', '--ki-text-supporting']],
      value,
    );
  }
});

test('S10: declared preferences apply from a document or theme root to its descendants', () => {
  for (const selector of [
    ':root:has([data-ki-contrast="more"])',
    ':root:not([data-ki-contrast="more"])',
    ':root:is(:has([data-ki-contrast="more"]), .default)',
    ':nth-child(1 of [data-ki-theme][data-ki-contrast="more"])',
    ':root [data-ki-contrast="more"]',
    ':root[data-ki-contrast]',
    ':is(:root, [data-ki-contrast="more"])',
    '[data-ki-theme] + [data-ki-contrast="more"]',
    '[data-ki-theme][data-ki-contrast="more"] ~ .panel',
  ]) {
    assert.deepEqual(checkTheme(`${selector} { --ki-text-supporting: #555; }`), [], selector);
  }

  for (const selector of [
    ':root[data-ki-contrast="more"]',
    ':root/* theme */[data-ki-contrast="more"]',
    'html[data-ki-contrast="MORE" i]',
    ':root:where([data-ki-transparency="reduce"], [data-ki-contrast="more"])',
    ':where([data-ki-theme="onmars"]:is([data-ki-contrast="more"]))',
    ':where(:is(:root, [data-ki-theme]):is([data-ki-contrast="more"]) [data-ki-theme])',
    '[data-ki-theme][data-ki-contrast="more"] > .panel',
    '[data-ki-theme][data-ki-contrast="more"] .heading + .panel',
    '.panel, [data-ki-theme][data-ki-contrast="more"]:has(.panel)',
  ]) {
    assert.deepEqual(
      checkTheme(`${selector} { --ki-text-supporting: #555; }`).map(({ code, fix }) => [code, fix]),
      [['mode-token', 'Set --ki-contrast-more-text-supporting instead.']],
      selector,
    );
  }

  const nested = `:root {
    &[data-ki-contrast="more"] { --ki-text-supporting: #555; }
  }
  [data-ki-theme][data-ki-contrast="more"] {
    & + .panel { --ki-text-supporting: #555; }
    .panel { --ki-text-supporting: #555; }
  }`;
  assert.deepEqual(
    checkTheme(nested).map(({ code, line }) => [code, line]),
    [
      ['mode-token', 2],
      ['mode-token', 6],
    ],
  );
});

test('S11: a floating panel with no backdrop filter warns at its final translucent fill', () => {
  const css = `:root {
    --ki-select-listbox-bg: #fff;
    --ki-select-listbox-backdrop-filter: var(--glass-effect);
    --glass-effect: NONE;
    --ki-select-listbox-bg: light-dark(#fff, var(--glass-fill));
    --glass-fill: rgb(36 36 36 / 80%);
    --ki-combobox-listbox-bg: #135b;
    --ki-combobox-listbox-backdrop-filter: none;
    --ki-fab-menu-scrim-bg: rgba(0,0,0,.5);
    --ki-fab-menu-scrim-backdrop-filter: none;
    --ki-card-bg: #ffffffcc;
    --ki-card-backdrop-filter: none;
    --ki-popover-bg: #ffffffcc;
    --ki-popover-backdrop-filter: blur(1rem);
    --ki-menu-bg: #ffffffcc;
  }
  .other { --ki-menu-backdrop-filter: none; }
  .solid { --ki-tooltip-bg: rgba(0,0,0,1); --ki-tooltip-backdrop-filter: none; }
  .glass {
    --ki-dialog-bg: #fff !important;
    --ki-dialog-bg: #ffffffcc;
    --ki-dialog-backdrop-filter: none;
  }
  .mixed {
    --ki-popover-bg: color-mix(in srgb, #fff 80%, transparent);
    --ki-popover-backdrop-filter: none;
  }
  .opaque-mix {
    --ki-popover-bg: color-mix(in srgb, transparent 0%, #fff);
    --ki-popover-backdrop-filter: none;
  }`;
  assert.deepEqual(
    checkTheme(css).map(({ code, severity, token, line }) => [code, severity, token, line]),
    [
      ['unblurred-translucent-panel', 'warning', '--ki-select-listbox-bg', 5],
      ['unblurred-translucent-panel', 'warning', '--ki-combobox-listbox-bg', 7],
      ['unblurred-translucent-panel', 'warning', '--ki-popover-bg', 25],
    ],
  );
});

test('S11: onmars checks clean with the same rules as consumer themes', () => {
  assert.deepEqual(checkTheme(readFileSync(filePath('../dist/css/tokens.css'), 'utf8')), []);
});

test('the CLI reports each mistake and preserves input order across files', () => {
  const clean = filePath('../dist/css/base.css');
  const result = cli('check-theme', fixture, clean, '--json');
  assert.equal(result.status, 1, result.stderr);
  const actual = JSON.parse(result.stdout);
  assert.deepEqual(actual, findings());
  assert.equal(actual[1].fix, 'Add a length unit, for example 0px.');
  assert.deepEqual(
    actual.map(({ code }) => code),
    [
      'unknown-token',
      'unitless-dimension',
      'private-token',
      'type-mismatch',
      'type-mismatch',
      'type-mismatch',
      'type-mismatch',
      'unblurred-translucent-panel',
      'mode-token',
    ],
  );
  const human = cli('check-theme', fixture);
  assert.ok(human.stdout.includes(`${fixture}:4:3`));
  assert.match(human.stdout, /0px/u);
});

test('a duration requires a time unit for a literal value', () => {
  const css = ':root { --ki-duration-fast: red; --ki-duration-fast: 0s; }';
  assert.deepEqual(
    checkTheme(css).map(({ code }) => code),
    ['type-mismatch'],
  );
});

test('token detection respects CSS strings, selectors, nesting, escapes and comments', () => {
  const css = String.raw`
    [title="[data-ki-contrast]"] {
      --unrelated: { --ki-mistake: 0; };
      content: "--_ki-fake: 0; }";
      @supports (--ki-mistake: 0) {
        & { --ki-button-padding-bl\6f ck /* size */: /* zero */0 !important }
      }
      --ki-text-supporting: red;
    }
  `;
  assert.deepEqual(
    checkTheme(css).map(({ code, token, line, fix }) => [code, token, line, fix]),
    [['unitless-dimension', '--ki-button-padding-block', 6, 'Add a length unit, for example 0px.']],
  );
});

const onmars = { theme: 'onmars' };
const onmarsCodes = (css) =>
  checkTheme(css, onmars)
    .filter(({ code }) => code.startsWith('onmars-'))
    .map(({ code, token }) => [code, token]);

test('S12: onmars warns for shapes, shadows and status tones outside their roles', () => {
  const css = `:root {
    --pill: var(--ki-radius-round);
    --ki-search-bar-radius: var(--pill);
    --ki-search-control-size: 28px;
    --ki-pagination-item-size: 40px;
    --ki-pagination-item-radius: 6px;
    --ki-slider-thumb-shadow: var(--ki-elevation-e2);
    --ki-drawer-shadow: 0 2px 5px #333;
    --tint: var(--ki-text-warning-high-em);
    --ki-rating-on-fg: var(--tint);
  }`;
  assert.deepEqual(onmarsCodes(css), [
    ['onmars-round', '--ki-search-bar-radius'],
    ['onmars-control-height', '--ki-search-control-size'],
    ['onmars-control-radius', '--ki-pagination-item-radius'],
    ['onmars-shadow', '--ki-slider-thumb-shadow'],
    ['onmars-shadow', '--ki-drawer-shadow'],
    ['onmars-status-tone', '--ki-rating-on-fg'],
  ]);
  assert.ok(checkTheme(css, onmars).every(({ severity }) => severity === 'warning'));
});

test('S12: onmars accepts proper pairings, round state and part roles, and elevation aliases', () => {
  const css = `:root {
    --ki-pagination-item-size: 3rem;
    --ki-pagination-item-radius: 12px;
    --ki-stepper-dot-radius: var(--ki-radius-round);
    --ki-slider-thumb-shadow: 0 0 #0000;
    --depth: var(--ki-elevation-e3);
    --ki-drawer-shadow: light-dark(var(--depth), var(--ki-elevation-e4));
  }`;
  assert.deepEqual(onmarsCodes(css), []);
});

test('S13: only a component with its own button and neither feedback token warns', () => {
  const shipped = new Map([
    ['--ki-example-bg', 'red'],
    ['--ki-landmark-bg', 'red'],
  ]);
  const sources = new Map([
    ['--ki-example-bg', 'example'],
    ['--ki-landmark-bg', 'landmark'],
  ]);
  const usage = new Map([
    ['ki-example', { primaryButton: true, tokens: new Set(['--ki-example-bg']) }],
    ['ki-landmark', { primaryButton: false, tokens: new Set(['--ki-landmark-bg']) }],
  ]);
  const { actions } = onmarsInventory(shipped, sources, usage);
  assert.deepEqual(actions, [['example', ['example-bg']]]);

  const rule = new Map([...shipped.keys()].map((name, offset) => [name, { text: 'red', offset }]));
  const found = [];
  checkOnmars(
    rule,
    {
      tokens: new Map([...shipped.keys()].map((name) => [name, 8])),
      controls: new Map(),
      defaults: new Map(),
      actions: new Map([['--ki-example-bg', 'example']]),
    },
    new Set(),
    (token, _offset, code, fix) => found.push([code, token, fix]),
  );
  assert.deepEqual(found, [
    [
      'onmars-action-states',
      '--ki-example-bg',
      'Provide hover and active feedback tokens for ki-example.',
    ],
  ]);
});

test('S13: shipped links, landmarks and controls with feedback tokens do not warn', () => {
  // ki-ai-label gained hover and pressed tokens, so no shipped component lacks them.
  assert.deepEqual(
    onmarsCodes(`:root {
    --ki-ai-label-bg: red;
    --ki-link-fg: red;
    --ki-breadcrumb-bg: red;
    --ki-top-nav-height: 48px;
    --ki-card-bg: red;
    --ki-drawer-bg: red;
    --ki-fab-bg: red;
    --ki-carousel-gap: 8px;
    --ki-stepper-dot-size: 16px;
  }`),
    [],
  );
});

test('S13: either shipped feedback token is enough to avoid a warning', () => {
  const hover = '--ki-example-hover-bg';
  const active = '--ki-example-active-bg';
  const sources = new Map([['--ki-example-bg', 'example']]);
  const shipped = new Map([
    [hover, 'red'],
    [active, 'blue'],
  ]);
  for (const token of [hover, active]) {
    const usage = new Map([['ki-example', { primaryButton: true, tokens: new Set([token]) }]]);
    assert.deepEqual(onmarsInventory(shipped, sources, usage).actions, []);
  }
});

test('S14: default and Material 3 checks leave onmars-specific rules off', () => {
  const css = ':root { --ki-search-bar-radius: var(--ki-radius-round); }';
  assert.deepEqual(checkTheme(css), []);
  assert.deepEqual(onmarsCodes(css), [['onmars-round', '--ki-search-bar-radius']]);
});

test('S17: reference-family tokens are exempt from all component rules', () => {
  const css = `:root {
    --ki-input-radius: var(--ki-radius-round);
    --ki-switch-control-height: 28px;
    --ki-icon-button-md-size: 56px;
    --ki-card-bg: var(--ki-surface-warning-tint);
    --ki-radio-dot-shadow: var(--ki-elevation-e2);
    --ki-button-md-padding-inline: 0;
    --ki-search-bar-radius: var(--ki-radius-round);
  }`;
  const actual = checkTheme(css, onmars);
  assert.deepEqual(
    actual.map(({ code, token }) => [code, token]),
    [
      ['unitless-dimension', '--ki-button-md-padding-inline'],
      ['onmars-round', '--ki-search-bar-radius'],
    ],
  );
  assert.equal(actual[0].fix, 'Add a length unit, for example 0px.');
});

test('S18: a shadow that aliases a focus ring is a focus halo, not an onmars elevation', () => {
  const css = `:root {
    --halo: var(--ki-input-focus-ring-shadow);
    --ki-search-bar-focus-shadow: var(--halo);
    --ki-slider-thumb-shadow: light-dark(var(--ki-focus-primary), var(--ki-focus-primary));
  }`;
  assert.deepEqual(onmarsCodes(css), []);
});

test('S18: a focus name alone does not exempt a shadow from the onmars rule', () => {
  const css = `:root {
    --ki-search-bar-focus-shadow: 0 2px 5px #333;
    --ki-toolbar-shadow: var(--ki-elevation-e3);
  }`;
  assert.deepEqual(onmarsCodes(css), [
    ['onmars-shadow', '--ki-search-bar-focus-shadow'],
    ['onmars-shadow', '--ki-toolbar-shadow'],
  ]);
});

test('S19: a height that aliases a touch target minimum is not an onmars control height', () => {
  const css = `:root {
    --ki-search-option-touch-height: var(--ki-menu-layout-touch-row-min);
    --ki-search-modal-row-height: var(--ki-size-target-touch);
  }`;
  assert.deepEqual(onmarsCodes(css), []);
});

test('S19: a 44px control height that is not a touch target is still reported', () => {
  for (const value of ['44px', 'var(--ki-layout-spacing-13xl)']) {
    assert.deepEqual(onmarsCodes(`:root { --ki-search-modal-row-height: ${value}; }`), [
      ['onmars-control-height', '--ki-search-modal-row-height'],
    ]);
  }
});

test('S17: a shared reference-design radius is outside the control-pair check', () => {
  const size = '--ki-example-control-sm-size';
  const radius = '--ki-button-sm-radius';
  const shipped = new Map([
    [size, '32px'],
    [radius, '8px'],
  ]);
  const sources = new Map([[size, 'example']]);
  const usage = new Map([['ki-example', { primaryButton: true, tokens: new Set([radius]) }]]);
  assert.deepEqual(onmarsInventory(shipped, sources, usage).controls, [
    ['example-control-sm-size', null],
  ]);
});
