// Builds @kimen/tokens: the token compositions (theme × scheme) merged
// into the stylesheets the package exports.
//
//   dist/css/tokens.css            the onmars default theme, both schemes
//   dist/css/tokens.<theme>.css    what an opt-in theme changes over the default
//   dist/css/base.css              the opt-in page contract
//   dist/css/core.css              spec 166: every token but the component ones
//   dist/css/ki-<tag>.css          spec 166: the component tokens one tag needs
//
// The emitted shape — one `light-dark()` declaration per scheme-dependent
// token, a colour-scheme contract on the token sheet itself, themed subtrees,
// themes as overrides — is documented where it is produced:
// ./scripts/theme-stylesheet.mjs.
//
// A warning-free build is the expected outcome. Layer overrides (primitive →
// theme → semantic → component, material3 over onmars, dark over light) are
// declared intentional via each config's include/source split — see
// style-dictionary.config.mjs. Any warning this build prints is therefore a
// real problem (a duplicate token in the same layer), not noise to ignore, and
// anything the stylesheet cannot express (a token that is not a colour and
// still depends on the scheme, two tokens compiling to one custom property)
// fails the build outright.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import StyleDictionary from 'style-dictionary';

import { bundleThemeCompiler } from './scripts/bundle-theme-compiler.mjs';
import {
  componentSourceOf,
  declaredNames,
  expandReferences,
  isFoundation,
  isPrivateFoundationToken,
  pick,
  pickModes,
  PUBLISHED_FOUNDATIONS,
  tagTokens,
  unresolvedReferences,
} from './scripts/component-sheets.mjs';
import { assertNoDeprecationDue, collectDeprecations } from './scripts/deprecation.mjs';
import { writeConsumerThemeData } from './scripts/generate-consumer-theme-data.mjs';
import { writeThemeCheckerData } from './scripts/generate-theme-checker-data.mjs';
import {
  assertInheritedTokens,
  combineSchemes,
  compactTokenStylesheet,
  compositionDeclarations,
  DENSITIES,
  densityRules,
  layeredOverrides,
  modeReassignments,
  renderBaseStylesheet,
  DEFAULT_THEME_SWITCHES,
  renderComponentStylesheet,
  renderThemeStylesheet,
  themeOverrides,
} from './scripts/theme-stylesheet.mjs';
import { sharedConfig, validateThemeRegistry, withDensity } from './style-dictionary.config.mjs';

const themeRegistry = await validateThemeRegistry();
const dist = new URL('./dist/css/', import.meta.url);

// A sheet that names a private foundation anywhere, in a declaration, a
// reference or a fallback, would read or publish a token no sheet declares.
function assertNoPrivateFoundation(css, file) {
  const named = [...new Set(css.match(/--ki-foundation-[a-z0-9-]+/gu) ?? [])].filter(
    isPrivateFoundationToken,
  );
  if (named.length > 0) {
    throw new Error(`dist/css/${file} names private foundations: ${named.join(', ')}`);
  }
}

async function composition(config) {
  const dictionary = await new StyleDictionary(config).getPlatformTokens('css');
  return compositionDeclarations(dictionary);
}

// Deprecations (spec 041) are declared on shared base definitions. An incomplete deprecation, a
// replacement that is not a live published token, or a deprecated token the
// package still ships at its removal version fails the build.
const { version } = JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8'));
const sharedTokens = (await new StyleDictionary(sharedConfig).getPlatformTokens('css')).allTokens;
const deprecations = collectDeprecations(sharedTokens);
assertNoDeprecationDue(deprecations, version);

await mkdir(dist, { recursive: true });

// One theme's two schemes merged into one expression per token, optionally
// varied (a density level) in both.
async function theme({ light, dark }, variant = (config) => config) {
  const declarations = combineSchemes({
    light: await composition(variant(light)),
    dark: await composition(variant(dark)),
  });
  return expandReferences(declarations, declarations, (token) =>
    token.startsWith('--ki-foundation-narrative-'),
  );
}

const { onmars: defaultTheme, ...optInConfigs } = themeRegistry;
const onmars = await theme(defaultTheme);
const optInThemes = await Promise.all(
  Object.entries(optInConfigs).map(async ([name, config]) => {
    const declarations = await theme(config);
    return { name, declarations, overrides: themeOverrides({ base: onmars, theme: declarations }) };
  }),
);

// Each mode re-points the tokens that have a value for it to that value, in
// the default stylesheet and for every theme at once; a theme's own mode
// values are among its overrides (./scripts/theme-stylesheet.mjs).
const baseModes = modeReassignments(onmars, deprecations);
// The same re-pointing must hold with each theme's own mode values.
for (const { declarations } of optInThemes) modeReassignments(declarations, deprecations);

// Density (spec 045): the document-inherited tokens, declared on :root alone,
// and one rule per level that reassigns them on any element.
const lightComposition = await composition(defaultTheme.light);
const inherited = new Set(
  [...lightComposition].filter(([, token]) => token.inherited).map(([name]) => name),
);
assertInheritedTokens({ declarations: onmars, inherited });
for (const { name, overrides } of optInThemes) {
  assertInheritedTokens({ declarations: onmars, inherited, overrides, label: name });
}
for (const { mode, declarations } of baseModes) {
  assertInheritedTokens({
    declarations: onmars,
    inherited,
    overrides: declarations,
    label: mode.name,
  });
}
const levels = [];
for (const level of DENSITIES) {
  const declarations = layeredOverrides({
    target: await theme(defaultTheme, (config) => withDensity(config, level)),
    layers: [onmars],
  });
  for (const name of declarations.keys()) {
    if (!inherited.has(name)) {
      throw new Error(
        `density ${level} reassigns ${name}, which is not inherited from the document`,
      );
    }
  }
  levels.push({ level, declarations });
}
const densities = densityRules(levels, onmars);

// Spec 061's style queries compare against the default blur, even when the
// theme replaces the public filter with a complete value.
const backdropDefaults = [
  ['--_ki-backdrop-filter-default', 'blur(var(--ki-effect-component-backdrop-blur))'],
  ['--_ki-listbox-backdrop-filter-default', 'blur(var(--ki-blur-48))'],
];
const baseWithBackdropDefaults = new Map([...onmars, ...backdropDefaults]);
// The full sheet declares no private foundation: every one it read is inlined
// where it is read, and only the published onmars v1 glass images remain
// (./scripts/component-sheets.mjs, PUBLISHED_FOUNDATIONS).
for (const name of PUBLISHED_FOUNDATIONS) {
  if (!onmars.has(name)) throw new Error(`the published foundation ${name} no longer exists`);
}
const inFullSheet = (name) => !isPrivateFoundationToken(name);
const fullCss = compactTokenStylesheet(
  renderBaseStylesheet(pick(baseWithBackdropDefaults, inFullSheet), {
    deprecations,
    modes: pickModes(baseModes, inFullSheet),
    inherited,
    densities,
  }),
  {
    declarations: onmars,
    modes: baseModes,
    inline: isFoundation,
    groupSchemeValues: true,
  },
);
assertNoPrivateFoundation(fullCss, 'tokens.css');
const fullGaps = unresolvedReferences(fullCss, declaredNames(fullCss));
if (fullGaps.length > 0) {
  throw new Error(`the full sheet reads tokens it does not declare: ${fullGaps.join(', ')}`);
}
await writeFile(new URL('tokens.css', dist), fullCss);

const modeSummary = (modes) =>
  modes.map(({ mode, declarations }) => `${mode.name} ${declarations.size}`).join(', ');
console.log(
  `✔ dist/css/tokens.css (theme: onmars — ${onmars.size} tokens, light + dark, ${deprecations.size} deprecated; densities: ${densities.map(({ level }) => level).join(', ')}; modes: ${modeSummary(baseModes)})`,
);

// Every foundation the theme reads is inlined (spec 166 D1), so the theme
// works over the core sheet, which carries no foundation, and over the full
// sheet, which carries no private one: the values are the same, only the
// expressions name the foundation's own expression instead of the token. A
// theme reassigns names the full sheet declares, never others, so it drops
// its overrides of private foundations, which nothing reads once inlined.
const themeSheets = new Map();
for (const { name, declarations, overrides } of optInThemes) {
  const published = pick(
    expandReferences(overrides, declarations, isPrivateFoundationToken),
    inFullSheet,
  );
  const css = compactTokenStylesheet(renderThemeStylesheet(name, published, { deprecations }), {
    declarations,
    modes: baseModes,
    inline: isFoundation,
    foundationsLast: true,
    transitive: true,
  });
  const file = `tokens.${name}.css`;
  assertNoPrivateFoundation(css, file);
  await writeFile(new URL(file, dist), css);
  themeSheets.set(name, css);
  console.log(`✔ dist/css/${file} (theme: ${name} — ${published.size} overrides of onmars)`);
}

// Spec 166: the core sheet and one sheet per tag, beside the full sheet. A
// token belongs to a component source when its base definition lives in
// tokens/component/. A shared style can declare a separate sheet group so a
// consumer loads just that style. The core carries the non-component tokens;
// a tag's sheet carries its sources and the tokens it borrows
// (./scripts/component-sheets.mjs). Each split declaration is the full
// sheet's own, compacted the same way.
const sourceOf = new Map(
  sharedTokens
    .filter(
      ({ filePath, $extensions }) =>
        componentSourceOf(filePath) !== null ||
        $extensions?.['dev.kimen.sheet-group'] !== undefined,
    )
    .map(({ name, filePath, $extensions }) => [
      `--${name}`,
      $extensions?.['dev.kimen.sheet-group'] === 'chart-palette'
        ? 'chart'
        : ($extensions?.['dev.kimen.sheet-group'] ?? componentSourceOf(filePath)),
    ]),
);
// The four legacy public images live with the components that paint them.
for (const name of PUBLISHED_FOUNDATIONS) {
  sourceOf.set(name, name.startsWith('--ki-foundation-onmars-v1-dialog-') ? 'dialog' : 'tooltip');
}
// Build-only workspace tooling, outside the published package graph: resolved
// from the workspace root at run time, as @kimen/elements' surface build does.
const { readComponentTokenUsage, readSceneTokenUsage } = await import(
  new URL('../../scripts/lib/component-token-usage.mjs', import.meta.url).href
);
const usage = await readComponentTokenUsage({
  componentsRoot: fileURLToPath(new URL('../elements/src/components/', import.meta.url)),
});
usage.set(
  'ki-scene',
  await readSceneTokenUsage(fileURLToPath(new URL('../animation/src/player/', import.meta.url))),
);
const tokensByTag = tagTokens({
  usage,
  sourceOf,
  expressions: [
    onmars,
    ...optInThemes.map(({ declarations }) => declarations),
    ...baseModes.map(({ declarations }) => declarations),
  ],
});
const tagNames = new Set([...tokensByTag.values()].flatMap((names) => [...names]));
// Tokens in shared groups with no owning tag stay available on the core
// when no component currently reads them.
const isCoreToken = (name) => !tagNames.has(name) && !isPrivateFoundationToken(name);
const compactSplit = (css) =>
  compactTokenStylesheet(css, {
    declarations: onmars,
    modes: baseModes,
    inline: isPrivateFoundationToken,
  });

const coreCss = compactSplit(
  renderBaseStylesheet(pick(baseWithBackdropDefaults, isCoreToken), {
    deprecations,
    modes: pickModes(baseModes, isCoreToken),
    inherited,
    densities,
  }),
);
const coreNames = declaredNames(coreCss);
const coreGaps = unresolvedReferences(coreCss, coreNames);
if (coreGaps.length > 0) {
  throw new Error(`the core sheet reads tokens it does not declare: ${coreGaps.join(', ')}`);
}
await writeFile(new URL('core.css', dist), coreCss);

for (const file of await readdir(dist)) {
  const retiredTheme = /^tokens\.([a-z0-9-]+)\.css$/u.exec(file);
  if (/^ki-[a-z0-9-]+\.css$/u.test(file) || (retiredTheme && !themeSheets.has(retiredTheme[1]))) {
    await rm(new URL(file, dist));
  }
}
const splitNames = new Set(coreNames);
for (const [tag, tokens] of tokensByTag) {
  const inSheet = (name) => tokens.has(name);
  const css = compactSplit(
    renderComponentStylesheet(pick(onmars, inSheet), {
      deprecations,
      modes: pickModes(baseModes, inSheet),
    }),
  );
  const names = declaredNames(css);
  const gaps = unresolvedReferences(css, new Set([...coreNames, ...names]));
  if (gaps.length > 0) {
    throw new Error(
      `the ${tag} sheet reads tokens neither it nor the core declares: ${gaps.join(', ')}`,
    );
  }
  for (const name of names) splitNames.add(name);
  // Keep one declaration per line while dropping repeated indentation from tag sheets.
  const content =
    css.replaceAll(/^ +(?=--ki-)/gmu, '') ||
    `/* ${tag} has no component tokens. Load the core and its owning component's sheet. */\n`;
  await writeFile(new URL(`${tag}.css`, dist), content);
}
const missingFromSplit = [...declaredNames(fullCss)].filter((name) => !splitNames.has(name));
if (missingFromSplit.length > 0) {
  throw new Error(`public tokens missing from the split sheets: ${missingFromSplit.join(', ')}`);
}
for (const [name, css] of themeSheets) {
  const gaps = unresolvedReferences(css, new Set([...splitNames, ...declaredNames(css)]));
  if (gaps.length > 0) {
    throw new Error(
      `${name} reads tokens the core and the tag sheets do not declare: ${gaps.join(', ')}`,
    );
  }
}
console.log(
  `✔ dist/css/core.css and ${tokensByTag.size} tag sheets (dist/css/ki-*.css), from ${new Set(sourceOf.values()).size} component sources`,
);

// The page contract (opt-in): what a consumer page needs beyond tokens to
// read as a Kimen page — the page background, the page text colour and the
// body typeface. The colour scheme is NOT here: it is declared by the token
// stylesheet, because the tokens themselves resolve from it.
//
// This sheet publishes NO tokens: it only consumes them. That is what keeps it
// outside the public token surface (scripts/lib/css-token-surface.mjs).
//
// Before registration (spec 001 S17) a custom element is an inline box, so
// the items of a group — segments, radios, options — run together as one line
// of text when the component script is late or fails. Until each tag
// registers, its items lay out as blocks: a readable list, no paint, zero
// specificity so any page rule wins, and nothing once the tag is defined.
const PRE_REGISTRATION_BLOCKS = [
  'ki-segment',
  'ki-radio',
  'ki-checkbox',
  'ki-option',
  'ki-menu-item',
  'ki-list-item',
  'ki-tab',
  'ki-tree-item',
  'ki-step',
  'ki-timeline-item',
  'ki-breadcrumb-item',
  'ki-sidebar-item',
  'ki-mobile-nav-item',
];
// A component that renders its content hidden while closed (a menu, a select's
// options, a dialog, a disclosure's body) must not show that content as plain
// page text before it registers: it would take room, then vanish at
// registration and shift everything below it. Until the tag is defined and has
// rendered (the same window as the pending avatar), the content a closed
// component also hides is hidden here, and nothing more:
//   - markup with `open` stays visible, as server-rendered output shows it;
//   - a trigger or a label the component renders visibly stays visible.
const PENDING = ':where(:is(:not(:defined), :not(.hydrated)))';
const hiddenWhile = (tags, condition, child) =>
  `:where(${tags.join(', ')})${PENDING}${condition ? `:where(:not(${condition}))` : ''}${
    child ? ` > :where(${child})` : ''
  } {
  display: none;
}`;
const CLOSED_OVERLAY_RULES = [
  // Hosts with no content of their own while closed, text children included.
  hiddenWhile(['ki-dialog', 'ki-drawer', 'ki-menu', 'ki-popover'], '[open]'),
  // Hosts that render a trigger and keep the panel closed until `open`. The
  // FAB menu stays out: its items can be native links, readable before
  // registration (Art. IV).
  hiddenWhile(['ki-reasoning', 'ki-sources', 'ki-user-menu'], '[open]', '*'),
  hiddenWhile(['ki-details'], '[open]', ':not([slot="summary"])'),
  // A call is open without `open` only while it has failed.
  hiddenWhile(['ki-tool-call'], '[open], [status="failed"]', '*'),
  // Children these components never render in their own markup, or render
  // only inside a popup that starts closed: options, commands, steps, items.
  hiddenWhile(
    [
      'ki-combobox',
      'ki-command-palette',
      'ki-lightbox',
      'ki-notification-center',
      'ki-select',
      'ki-tour',
    ],
    '',
    '*',
  ),
  // The search field slots its leading and trailing content in the bar, and
  // its results in a view that starts closed.
  hiddenWhile(['ki-search'], '', ':not([slot])'),
  hiddenWhile(['ki-search'], '[open]', '[slot="results"]'),
];

// Registration can precede Stencil's first render. Keep the reservation
// until the hydrated component takes over the same token-sized box.
const pendingAvatar =
  'ki-avatar:is(:not(:defined), :not(.hydrated)):not([hidden], ki-avatar-group > ki-avatar)';
const avatarSizeFallbacks = ['xxs', 'xs', 'sm', 'lg', 'xl'].map(
  (size) => `:where(${pendingAvatar}[size="${size}"]) {
  inline-size: var(--ki-avatar-${size}-size);
  block-size: var(--ki-avatar-${size}-size);
}`,
);
const pageContractCss = `:root {
  background-color: var(--ki-surface-base);
  color: var(--ki-text-high-em);
  font-family: var(--ki-typography-family-body);
}

:where(${PRE_REGISTRATION_BLOCKS.join(', ')}):where(:not(:defined)) {
  display: block;
}

${CLOSED_OVERLAY_RULES.join('\n\n')}

:where(${pendingAvatar}) {
  display: inline-flex;
  flex: none;
  inline-size: var(--ki-avatar-md-size);
  block-size: var(--ki-avatar-md-size);
  vertical-align: middle;
}

${avatarSizeFallbacks.join('\n\n')}

:where(ki-link:not(:defined) > a[href]) {
  color: var(--ki-link-fg, var(--ki-text-primary-high-em));
  text-decoration-thickness: var(--ki-link-underline-thickness);
  text-underline-offset: var(--ki-link-underline-offset);
}

:where(ki-link:not(:defined)[variant="neutral"] > a[href]) {
  color: var(--ki-link-neutral-fg, var(--ki-text-high-em));
}

:where(ki-link > a[href] > ki-icon) {
  font-size: var(--ki-link-icon-size);
  margin-inline-start: var(--ki-link-icon-gap);
}

:where(ki-card > a[slot="header"]) :where(h1, h2, h3, h4, h5, h6) {
  margin: var(--ki-layout-spacing-zero);
  font: inherit;
}

:where(ki-confirmation > dl:has(> dt)) {
  display: grid;
  grid-template-columns: fit-content(50%) minmax(0, 1fr);
  gap: var(--ki-confirmation-details-row-gap) var(--ki-confirmation-details-column-gap);
}

:where(ki-confirmation > dl > dt) {
  color: var(--ki-confirmation-supporting-fg);
}

:where(ki-confirmation > dl > dd) {
  margin: var(--ki-layout-spacing-zero);
  color: var(--ki-confirmation-fg);
}
`;

await writeFile(new URL('base.css', dist), pageContractCss);

console.log('✔ dist/css/base.css (page contract — opt-in)');

await writeThemeCheckerData({
  sharedTokens,
  usage,
  baseModes,
  privateDefaults: [...backdropDefaults, ...DEFAULT_THEME_SWITCHES],
  sheets: [fullCss, ...themeSheets.values(), pageContractCss],
  onmars,
  sourceOf,
});

await writeConsumerThemeData(defaultTheme, { publicNames: declaredNames(fullCss), inherited });
await bundleThemeCompiler();
