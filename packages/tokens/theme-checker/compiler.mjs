import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import StyleDictionary from 'style-dictionary';
import { tokenize, TokenType as T } from '@csstools/css-tokenizer';

import { expandReferences } from '../scripts/component-sheets.mjs';
import {
  assertThemeName,
  combineSchemes,
  compositionDeclarations,
  DENSITIES,
  MODES,
  resolveModeTokens,
} from '../scripts/theme-stylesheet.mjs';
import { cssComposition, projectCssValue, resolvedColorMix } from './composition.mjs';
import { assertOpaqueBase } from './contrast-colors.mjs';
import { consumerThemeData, SCHEMES } from './consumer-data.mjs';
import { checkConsumerStylesheet, renderConsumerStylesheet } from './consumer-stylesheet.mjs';

const pathSegment = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const reference = /\{([^{}]+)\}/gu;
const variable = /var\(\s*(--[\w-]+)/giu;
const densities = ['default', ...DENSITIES];
const modes = ['default', ...MODES.map(({ name }) => name)];
const cssName = (path) => path.replaceAll('.', '-');

function record(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value;
}

function fields(value, expected, label) {
  const keys = Object.keys(record(value, label));
  if (keys.length !== expected.length || expected.some((name) => !keys.includes(name))) {
    throw new Error(`${label} must contain exactly ${expected.join(', ')}`);
  }
}

function pathFrom(value, directory, label) {
  if (typeof value !== 'string' || value.trim() === '' || value.includes('\0')) {
    throw new Error(`${label} must be a non-empty path`);
  }
  return resolve(directory, value);
}

function configPaths(config, directory) {
  fields(
    config,
    [
      'version',
      'name',
      'base',
      'sources',
      'light',
      'dark',
      'contrast',
      'reducedTransparency',
      'density',
      'output',
    ],
    'Theme config',
  );
  if (config.version !== 1) throw new Error('Unsupported theme config version. Use version 1.');
  if (typeof config.name !== 'string') throw new Error('Theme name must be a string');
  assertThemeName(config.name);
  if (config.base !== 'onmars' && config.base !== null) {
    throw new Error('Theme base must be "onmars" or null');
  }
  fields(config.contrast, SCHEMES, 'contrast');
  fields(config.reducedTransparency, SCHEMES, 'reducedTransparency');
  fields(config.density, densities, 'density');
  const output = record(config.output, 'output');
  const native = Object.hasOwn(output, 'native');
  fields(output, native ? ['css', 'compiled', 'native'] : ['css', 'compiled'], 'output');
  const files = (list, label) => {
    if (!Array.isArray(list)) throw new Error(`${label} must be an array of DTCG JSON paths`);
    return list.map((file) => pathFrom(file, directory, label));
  };
  const perScheme = (source, label) =>
    Object.fromEntries(
      SCHEMES.map((scheme) => [scheme, files(source[scheme], `${label}.${scheme}`)]),
    );
  return {
    common: files(config.sources, 'sources'),
    schemes: Object.fromEntries(SCHEMES.map((scheme) => [scheme, files(config[scheme], scheme)])),
    contrast: perScheme(config.contrast, 'contrast'),
    reducedTransparency: perScheme(config.reducedTransparency, 'reducedTransparency'),
    density: Object.fromEntries(
      densities.map((level) => [level, files(config.density[level], `density.${level}`)]),
    ),
    css: pathFrom(config.output.css, directory, 'output.css'),
    compiled: pathFrom(output.compiled, directory, 'output.compiled'),
    native: native ? pathFrom(output.native, directory, 'output.native') : undefined,
  };
}

function tokenEntries(group, file, path = [], inheritedType) {
  record(group, `${file} ${path.join('.')}`);
  const type = group.$type ?? inheritedType;
  if (type !== undefined && (typeof type !== 'string' || !type)) {
    throw new Error(`${file}: ${path.join('.')} has an invalid $type`);
  }
  if (Object.hasOwn(group, '$value')) {
    if (
      !path.length ||
      group.$value === null ||
      Object.keys(group).some((key) => !key.startsWith('$'))
    ) {
      throw new Error(`${file}: invalid DTCG token ${path.join('.')}`);
    }
    return [[path.join('.'), group.$value, type ?? null]];
  }
  return Object.entries(group).flatMap(([key, child]) => {
    if (['$type', '$description', '$extensions', '$schema', '$deprecated'].includes(key)) return [];
    if (!pathSegment.test(key) || key === 'constructor' || key === 'prototype') {
      throw new Error(`${file}: unsupported DTCG path segment ${key}`);
    }
    return tokenEntries(child, file, [...path, key], type);
  });
}

function rawStrings(value) {
  if (typeof value === 'string') return [value];
  if (value !== null && typeof value === 'object') return Object.values(value).flatMap(rawStrings);
  return [];
}

function verifySource(entries, known, publicPaths, target, file) {
  for (const [path, value] of entries) {
    const isKimen = path === 'ki' || cssName(path).startsWith('ki-');
    if (isKimen && !publicPaths.has(path)) {
      throw new Error(`${file}: unknown or private Kimen token ${path}`);
    }
    if (isKimen && !target(path)) {
      throw new Error(
        `${file}: ${path} belongs to a different scheme, preference or density layer`,
      );
    }
    for (const text of rawStrings(value)) {
      for (const [, ref] of text.matchAll(reference)) {
        if ((ref === 'ki' || cssName(ref).startsWith('ki-')) && !publicPaths.has(ref)) {
          throw new Error(`${file}: unknown or private Kimen reference ${ref}`);
        }
      }
      for (const [, name] of text.matchAll(variable)) {
        if (name.startsWith('--_ki-') || (name.startsWith('--ki-') && !known.has(name.slice(2)))) {
          throw new Error(`${file}: unknown or private Kimen reference ${name}`);
        }
      }
    }
  }
}

async function sourceLayer(files, known, publicPaths, target) {
  const layer = new Map();
  for (const file of files) {
    const entries = tokenEntries(JSON.parse(await readFile(file, 'utf8')), file);
    verifySource(entries, known, publicPaths, target, file);
    for (const [path, value, type] of entries) {
      if (layer.has(path)) throw new Error(`${file}: duplicate DTCG token ${path} in one layer`);
      layer.set(path, [value, type]);
    }
  }
  return layer;
}

const seedLayer = (entries) => new Map(entries.map(([path, value, type]) => [path, [value, type]]));

const RAMP_STEP = /^ki\.color\.([a-z-]+)\.(\d+)$/u;

/** Tonal ramps (50 to 950) and their published steps. */
function tonalRamps(publicPaths) {
  const ramps = new Map();
  for (const path of publicPaths) {
    const [, ramp, step] = RAMP_STEP.exec(path) ?? [];
    if (ramp) ramps.set(ramp, [...(ramps.get(ramp) ?? []), step]);
  }
  return new Map([...ramps].filter(([, steps]) => steps.includes('50') && steps.includes('950')));
}

/**
 * Ramps a seeded theme changes only in part. The steps it leaves keep the
 * seed's values, so states that read them mix two ramps.
 */
function partialRamps(ramps, ownPaths) {
  return [...ramps].flatMap(([ramp, steps]) => {
    const own = steps.filter((step) => ownPaths.has(`ki.color.${ramp}.${step}`));
    return own.length > 0 && own.length < steps.length ? [{ ramp, own, total: steps.length }] : [];
  });
}

function groupTokens(tokens) {
  const root = Object.create(null);
  for (const [path, [value, type]] of tokens) {
    const parts = path.split('.');
    const name = parts.pop();
    const group = parts.reduce((parent, part) => {
      parent[part] ??= Object.create(null);
      if (Object.hasOwn(parent[part], '$value')) {
        throw new Error(`DTCG path is both a group and a token: ${path}`);
      }
      return parent[part];
    }, root);
    if (Object.hasOwn(group, name)) {
      throw new Error(`DTCG path is both a group and a token: ${path}`);
    }
    group[name] = type === null ? { $value: value } : { $value: value, $type: type };
  }
  return root;
}

function combineLayers(...layers) {
  const result = new Map();
  for (const layer of layers) {
    for (const [path, [value, type]] of layer) {
      const previous = result.get(path)?.[1];
      if (type && previous && type !== previous) {
        throw new Error(`${path}: expected DTCG type ${previous}, got ${type}`);
      }
      result.set(path, [value, type ?? previous ?? null]);
    }
  }
  return result;
}

function verifyReferences(tokens) {
  const resolved = new Set();
  const active = new Set();
  function visit(path) {
    if (resolved.has(path)) return;
    if (active.has(path)) throw new Error(`DTCG reference cycle at ${path}`);
    active.add(path);
    for (const text of rawStrings(tokens.get(path)[0])) {
      for (const [, ref] of text.matchAll(reference)) {
        if (!tokens.has(ref)) throw new Error(`${path}: unresolved DTCG reference ${ref}`);
        visit(ref);
      }
    }
    active.delete(path);
    resolved.add(path);
  }
  for (const path of tokens.keys()) visit(path);
}

// Restricted layers may define local helpers. Check the transitive consumers
// in the assembled graph, including helpers first defined in that layer.
function verifyLayerAliases(tokens, publicPaths, layers) {
  const pathsByName = new Map([...tokens.keys()].map((path) => [`--${cssName(path)}`, path]));
  const consumers = new Map();
  for (const [path, [value]] of tokens) {
    for (const text of rawStrings(value)) {
      const dependencies = [
        ...[...text.matchAll(reference)].map(([, target]) => target),
        ...[...text.matchAll(variable)].map(([, name]) => pathsByName.get(name)),
      ];
      for (const target of dependencies) {
        const readers = consumers.get(target) ?? new Set();
        readers.add(path);
        consumers.set(target, readers);
      }
    }
  }
  for (const { entries, accepts, label, stopAtPublic } of layers) {
    for (const source of entries.keys()) {
      if (stopAtPublic && publicPaths.has(source)) continue;
      const reached = new Set([source]);
      for (const path of reached) {
        for (const reader of consumers.get(path) ?? []) {
          if (publicPaths.has(reader)) {
            if (!accepts(reader)) {
              throw new Error(`${label}: ${source} also changes ${reader} outside this layer`);
            }
            // Preferences can reuse a scheme's public tokens as defaults.
            if (stopAtPublic) continue;
          }
          reached.add(reader);
        }
      }
    }
  }
}

async function dictionary(tokens) {
  verifyReferences(tokens);
  return new StyleDictionary({
    ...cssComposition,
    tokens: groupTokens(tokens),
    usesDtcg: true,
    log: { warnings: 'error', verbosity: 'silent' },
  }).getPlatformTokens('css');
}

const publicDeclarations = (all, known) => {
  const expressions = new Map([...all].map(([name, token]) => [name, token.expression]));
  return new Map(
    [...expandReferences(expressions, expressions, (name) => !known.has(name.slice(2)))]
      .filter(([name]) => known.has(name.slice(2)))
      .map(([name, expression]) => [name, { ...all.get(name), expression }]),
  );
};

function densityDeclarations(all, inherited) {
  return new Map(
    [...inherited]
      .filter((name) => all.has(name))
      .map((name) => [
        name,
        { expression: all.get(name).resolved, resolved: all.get(name).resolved },
      ]),
  );
}

function nativeProfiles(result, dictionary, known, scheme, density) {
  for (const mode of modes) {
    const profile = `${scheme}/${density}/${mode}`;
    const { has, tokenValue } = resolveModeTokens(dictionary, mode, scheme, {
      preferAliasType: true,
      stringify: ({ type, value }) => projectCssValue(type, value),
    });
    const base = tokenValue('ki-surface-base').value;
    assertOpaqueBase(typeof base === 'string' ? resolvedColorMix(base) : base, profile);
    const values = {};
    for (const name of known) {
      if (!has(name)) continue;
      const { type, value } = tokenValue(name);
      values[name] = { type: type ?? null, value };
    }
    result[profile] = values;
  }
}

function comparableCss(value) {
  // The text projection of a composite can retain hex alpha from a DTCG
  // member that CSS normalized earlier. Use the existing color transform
  // and leave hashes inside strings or URLs alone.
  return tokenize({ css: resolvedColorMix(value) })
    .map(([kind, text]) =>
      kind === T.Hash && /^#(?:[\da-f]{4}|[\da-f]{8})$/iu.test(text)
        ? projectCssValue('color', text)
        : text,
    )
    .join('');
}

async function nativeThemeFiles(compiled, directory, configPath) {
  let modulePath;
  try {
    modulePath = createRequire(configPath).resolve('@kimen/react-native/build-theme');
  } catch (error) {
    throw new Error('Install @kimen/react-native in the app to build output.native.', {
      cause: error,
    });
  }
  const { nativeThemeModules } = await import(pathToFileURL(modulePath).href);
  if (typeof nativeThemeModules !== 'function')
    throw new Error('Install a version of @kimen/react-native with consumer theme support.');
  return [...nativeThemeModules(compiled)].map(([file, contents]) => [
    resolve(directory, file),
    contents,
  ]);
}

/** Build application DTCG files into a validated stylesheet and platform-neutral token data. */
export async function buildTheme(configFile) {
  const configPath = resolve(configFile);
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  const paths = configPaths(config, dirname(configPath));
  const sources = [
    configPath,
    ...paths.common,
    ...Object.values(paths.schemes).flat(),
    ...Object.values(paths.contrast).flat(),
    ...Object.values(paths.reducedTransparency).flat(),
    ...Object.values(paths.density).flat(),
  ];
  if (
    paths.css === paths.compiled ||
    [paths.css, paths.compiled].some((file) => sources.includes(file))
  ) {
    throw new Error('Theme outputs must be distinct from each other and from the input files');
  }
  const data = consumerThemeData();
  const publicPaths = new Set(data.publicPaths);
  const known = new Set(data.publicPaths.map(cssName));
  const inherited = new Set(data.inherited);
  const isPreference = (path) => MODES.some(({ name }) => path.startsWith(`ki.${name}.`));
  const isDensity = (path) => inherited.has(`--${cssName(path)}`);
  const isScheme = (path) => !isPreference(path) && !isDensity(path);
  const layer = (files, target) => sourceLayer(files, known, publicPaths, target);
  const shared = await layer(paths.common, isScheme);
  const densityLayers = new Map(
    await Promise.all(
      densities.map(async (level) => [level, await layer(paths.density[level], isDensity)]),
    ),
  );
  const ramps = tonalRamps(data.publicPaths);
  const pathByName = new Map(data.publicPaths.map((path) => [`--${cssName(path)}`, path]));
  const inputs = {};
  const partial = new Map();
  const compositions = {};
  const levelCompositions = { light: {}, dark: {} };
  const dictionaries = { light: {}, dark: {} };
  const base = config.base === null ? new Map() : seedLayer(data.defaults);
  for (const scheme of SCHEMES) {
    const seed = scheme === 'dark' && config.base !== null ? seedLayer(data.dark) : new Map();
    const preferences = [
      { files: paths.reducedTransparency[scheme], mode: 'reduced-transparency' },
      { files: paths.contrast[scheme], mode: 'contrast-more' },
    ];
    const preferenceLayers = await Promise.all(
      preferences.map(async ({ files, mode }) => {
        const accepts = (path) => path.startsWith(`ki.${mode}.`);
        return { entries: await layer(files, accepts), accepts, label: `${scheme}/${mode}` };
      }),
    );
    const schemeEntries = await layer(paths.schemes[scheme], isScheme);
    if (config.base !== null) {
      const own = new Set([...shared.keys(), ...schemeEntries.keys()]);
      for (const { ramp, own: steps, total } of partialRamps(ramps, own)) {
        const key = `${ramp}:${steps.join(',')}`;
        partial.set(key, {
          ramp,
          steps,
          total,
          schemes: [...(partial.get(key)?.schemes ?? []), scheme],
        });
      }
    }
    const restricted = [
      {
        entries: schemeEntries,
        accepts: isScheme,
        label: scheme,
        stopAtPublic: true,
      },
      ...preferenceLayers,
      { entries: densityLayers.get('default'), accepts: isDensity, label: 'density default' },
    ];
    const input = combineLayers(base, seed, shared, ...restricted.map(({ entries }) => entries));
    inputs[scheme] = input;
    const missing = data.publicPaths.filter((path) => !input.has(path));
    if (missing.length) {
      throw new Error(
        `${scheme}: missing ${missing.length} public token(s): ${missing.slice(0, 8).join(', ')}`,
      );
    }
    for (const density of densities) {
      const densitySeed =
        config.base !== null && data.densities[density]
          ? seedLayer(data.densities[density])
          : new Map();
      const entries = densityLayers.get(density);
      const variant = density === 'default' ? input : combineLayers(input, densitySeed, entries);
      verifyLayerAliases(
        variant,
        publicPaths,
        density === 'default'
          ? restricted
          : [...restricted, { entries, accepts: isDensity, label: `density ${density}` }],
      );
      const resolved = await dictionary(variant);
      dictionaries[scheme][density] = resolved;
      const all = compositionDeclarations(resolved);
      const declarations = densityDeclarations(all, inherited);
      if (density === 'default') {
        compositions[scheme] = publicDeclarations(all, known);
        for (const [name, value] of declarations) compositions[scheme].set(name, value);
      }
      levelCompositions[scheme][density] = declarations;
    }
  }

  for (const { ramp, steps, total, schemes } of partial.values()) {
    const where = schemes.length === SCHEMES.length ? 'both schemes' : `the ${schemes[0]} scheme`;
    console.warn(
      `warning: ${config.name} sets ${steps.length} of ${total} ${ramp} tones (${steps.join(', ')}) in ${where}. ` +
        `The other tones keep the ${config.base} values, so states that read them mix two ramps and can fail contrast. ` +
        `Supply the complete ki.color.${ramp} ramp.`,
    );
  }

  const declarations = combineSchemes(compositions);
  const levels = DENSITIES.map((level) => ({
    level,
    declarations: combineSchemes({
      light: levelCompositions.light[level],
      dark: levelCompositions.dark[level],
    }),
  }));
  const css = renderConsumerStylesheet(declarations, levels);
  const profiles = {};
  for (const scheme of SCHEMES) {
    for (const density of densities)
      nativeProfiles(profiles, dictionaries[scheme][density], known, scheme, density);
  }
  // A contrast failure names the last public token each colour reads: the
  // one a theme can set, such as a ramp tone.
  const originOf = (scheme) => (name) => {
    let path = pathByName.get(name);
    if (!path) return undefined;
    let origin = path;
    for (const seen = new Set(); !seen.has(path); ) {
      seen.add(path);
      if (publicPaths.has(path)) origin = path;
      const [value] = inputs[scheme].get(path) ?? [];
      const alias = typeof value === 'string' ? /^\{([^{}]+)\}$/u.exec(value) : null;
      if (!alias) break;
      path = alias[1];
    }
    return origin;
  };
  const failures = checkConsumerStylesheet(
    css,
    paths.css,
    (profile, values) => {
      for (const [name, actual] of values) {
        const token = profiles[profile][name.slice(2)];
        const projected = projectCssValue(token.type, token.value);
        if (projected !== actual && comparableCss(projected) !== comparableCss(actual)) {
          throw new Error(
            `${profile}: ${name} differs between the stylesheet (${actual}) and compiled profile (${projected})`,
          );
        }
      }
    },
    originOf,
  );
  if (failures.length) {
    throw new Error(
      failures.map(({ token, fix }) => (token ? `${token}: ${fix}` : fix)).join('\n'),
    );
  }

  const compiled = { version: 1, name: config.name, profiles };
  const outputs = [
    [paths.css, css],
    [paths.compiled, `${JSON.stringify(compiled)}\n`],
  ];
  if (paths.native) outputs.push(...(await nativeThemeFiles(compiled, paths.native, configPath)));
  const outputPaths = outputs.map(([file]) => file);
  const files = new Set([...sources, ...outputPaths]);
  const conflicts = (file) => {
    for (let parent = dirname(file); dirname(parent) !== parent; parent = dirname(parent)) {
      if (files.has(parent)) return true;
    }
    return false;
  };
  if (
    new Set(outputPaths).size !== outputPaths.length ||
    outputPaths.some((file) => sources.includes(file)) ||
    [...files].some(conflicts)
  ) {
    throw new Error('Theme outputs must be distinct from each other and from the input files');
  }
  for (const [file, contents] of outputs) {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, contents);
  }
  return compiled;
}
