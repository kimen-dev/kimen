// Kimen tokens: DTCG sources → CSS custom properties (constitution Art. VI).
// Layers: primitive → theme (onmars is the default theme) → semantic →
// component. This file declares the four token COMPOSITIONS (theme × scheme)
// and how their values are transformed; ./build.mjs merges them into the
// published stylesheets (see ./scripts/theme-stylesheet.mjs for the emitted
// shape). Run via ./build.mjs.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import StyleDictionary from 'style-dictionary';

import { cssComposition, resolvedColorMix } from './theme-checker/composition.mjs';
import { assertOpaqueBase } from './theme-checker/contrast-colors.mjs';
import { componentTokenSource } from './scripts/component-sheets.mjs';
import { assertThemeName, MODES, resolveModeTokens } from './scripts/theme-stylesheet.mjs';

const comparePath = (left, right) => (left < right ? -1 : left > right ? 1 : 0);
const componentDirectory = new URL('./tokens/component/', import.meta.url);
const componentSources = readdirSync(componentDirectory, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.tokens.json'))
  .map((entry) => `tokens/component/${entry.name}`)
  .sort(comparePath);
const componentBaseLayers = componentSources.filter(
  (sourcePath) => componentTokenSource(sourcePath)?.theme === undefined,
);
const material3ComponentOverrides = componentSources.filter(
  (sourcePath) => componentTokenSource(sourcePath)?.theme === 'material3',
);
const componentBases = new Set(componentBaseLayers);

for (const overridePath of material3ComponentOverrides) {
  const basePath = `tokens/component/${componentTokenSource(overridePath).component}.tokens.json`;
  if (!componentBases.has(basePath)) {
    throw new Error(`Component token override has no base source: ${overridePath}`);
  }
}

const FOUNDATION = ['tokens/primitive.tokens.json', 'tokens/themes/onmars.tokens.json'];
const SEMANTIC = ['tokens/semantic.tokens.json'];
const ONMARS_OVERRIDES = ['tokens/themes/onmars-v2.tokens.json'];
// The material3 layer only overrides tokens the base layers already define
// (theme over onmars theme, semantic over semantic, component over component).
const MATERIAL3_OVERRIDES = [
  'tokens/themes/material3.tokens.json',
  'tokens/semantic/material3.tokens.json',
  ...material3ComponentOverrides,
];

// Every composition is layer-ordered, while file discovery within the
// component layer is deterministic: all bases first, then theme overrides.
const LAYERS = [...FOUNDATION, ...SEMANTIC, ...componentBaseLayers];

// Layer overrides are declared through Style Dictionary's include/source
// split: overriding an `include` token from `source` is silent by design,
// while two `source` files colliding still emits a "Token collisions
// detected" warning. Each layer stays collision-checked as `source` in
// exactly one composition (base layers in sharedConfig, material3 overrides in
// material3LightConfig, each dark-mode file as the sole source of its own
// config), so intentional overrides are quiet and a genuine duplicate —
// e.g. two component files defining the same token — still warns.
//
// A composition carries no `files`: no composition is a stylesheet on its own.
// The scheme pair of each theme is merged into one declaration per token and
// a theme is emitted as its difference from the default theme, which takes
// the base and opt-in dictionaries together (./build.mjs).
export { resolvedColorMix };

export const sharedConfig = {
  source: LAYERS,
  ...cssComposition,
};

export const lightConfig = {
  ...sharedConfig,
  include: LAYERS,
  source: ONMARS_OVERRIDES,
};

export const darkConfig = {
  include: [...LAYERS, ...ONMARS_OVERRIDES],
  source: ['tokens/modes/dark.tokens.json'],
  ...cssComposition,
};

export const material3LightConfig = {
  include: LAYERS,
  source: MATERIAL3_OVERRIDES,
  ...cssComposition,
};

// material3's dark scheme deliberately does NOT include the onmars dark file:
// a theme's dark values are its own decision, never inherited from another
// theme's mode file.
export const material3DarkConfig = {
  include: [...LAYERS, ...MATERIAL3_OVERRIDES],
  source: ['tokens/modes/material3.dark.tokens.json'],
  ...cssComposition,
};

// Scheme compositions shared by the CSS build and the native projection.
export const themeRegistry = {
  onmars: { light: lightConfig, dark: darkConfig },
  material3: { light: material3LightConfig, dark: material3DarkConfig },
};

export function readNativeThemeDictionary(config, extraSources = []) {
  const absolutePaths = Object.fromEntries(
    ['include', 'source']
      .filter((key) => config[key])
      .map((key) => [
        key,
        config[key].map((path) => fileURLToPath(new URL(path, import.meta.url))),
      ]),
  );
  return new StyleDictionary({
    ...config,
    ...absolutePaths,
    source: [...absolutePaths.source, ...extraSources],
    platforms: { 'react-native': { transforms: ['name/kebab'] } },
  }).getPlatformTokens('react-native');
}

export async function validateThemeRegistry() {
  const isSourceList = (paths) =>
    Array.isArray(paths) && paths.every((path) => typeof path === 'string' && path.length > 0);
  for (const [name, theme] of Object.entries(themeRegistry)) {
    assertThemeName(name);
    for (const scheme of ['light', 'dark']) {
      const config = theme?.[scheme];
      if (
        !isSourceList(config?.source) ||
        config.source.length === 0 ||
        (config.include !== undefined && !isSourceList(config.include)) ||
        !config.platforms?.css?.transformGroup
      ) {
        throw new Error(
          `invalid theme ${JSON.stringify(name)}: missing or invalid ${scheme} configuration`,
        );
      }
    }
    if (Object.keys(theme).length !== 2) {
      throw new Error(
        `invalid theme ${JSON.stringify(name)}: expected only light and dark schemes`,
      );
    }
  }
  if (!themeRegistry.onmars) throw new Error('missing default theme "onmars"');
  for (const [name, schemes] of Object.entries(themeRegistry)) {
    for (const [scheme, config] of Object.entries(schemes)) {
      const dictionary = await readNativeThemeDictionary(config);
      for (const mode of ['default', ...MODES.map((item) => item.name)]) {
        const { tokenValue } = resolveModeTokens(dictionary, mode, scheme);
        const { value } = tokenValue('ki-surface-base');
        assertOpaqueBase(
          resolvedColorMix(value),
          `theme ${JSON.stringify(name)} ${scheme} ${mode}`,
        );
      }
    }
  }
  return themeRegistry;
}

// Modes (specs 043/044) need no composition of their own: the value a token
// takes under a mode is a token of every composition, `ki.<mode>.<path>`
// (`--ki-contrast-more-outline-control`), defined next to the token it
// replaces and reassigned per theme and scheme like any other token. The
// stylesheet re-points each such token to its mode value under the mode
// (./scripts/theme-stylesheet.mjs).

// Densities (spec 045): a level reassigns the document-inherited density
// tokens and nothing else. Its composition is the default one with the
// level's file as the sole `source`.
export const DENSITY_SOURCES = Object.freeze({
  compact: 'tokens/modes/compact.tokens.json',
  touch: 'tokens/modes/touch.tokens.json',
});

export function withDensity(config, level) {
  const source = DENSITY_SOURCES[level];
  if (source === undefined) throw new Error(`unknown density ${JSON.stringify(level)}`);
  return {
    ...config,
    include: [...(config.include ?? []), ...config.source],
    source: [source],
  };
}
