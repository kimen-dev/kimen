import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import StyleDictionary from 'style-dictionary';

import { expandReferences } from '../scripts/component-sheets.mjs';
import {
  assertThemeName,
  combineSchemes,
  compositionDeclarations,
  DENSITIES,
  MODES,
  resolveModeTokens,
} from '../scripts/theme-stylesheet.mjs';
import { cssComposition, resolvedColorMix } from './composition.mjs';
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
  fields(config.output, ['css', 'compiled'], 'output');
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
    compiled: pathFrom(config.output.compiled, directory, 'output.compiled'),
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
    const { has, tokenValue } = resolveModeTokens(dictionary, mode, scheme);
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
  const layer = (files, target) => sourceLayer(files, known, publicPaths, target);
  const shared = await layer(paths.common, (path) => !isPreference(path) && !isDensity(path));
  const densityLayers = new Map(
    await Promise.all(
      densities.map(async (level) => [level, await layer(paths.density[level], isDensity)]),
    ),
  );
  const compositions = {};
  const levelCompositions = { light: {}, dark: {} };
  const dictionaries = { light: {}, dark: {} };
  const base = config.base === null ? new Map() : seedLayer(data.defaults);
  for (const scheme of SCHEMES) {
    const seed = scheme === 'dark' && config.base !== null ? seedLayer(data.dark) : new Map();
    const input = combineLayers(
      base,
      seed,
      shared,
      await layer(paths.schemes[scheme], (path) => !isPreference(path) && !isDensity(path)),
      await layer(paths.reducedTransparency[scheme], (path) =>
        path.startsWith('ki.reduced-transparency.'),
      ),
      await layer(paths.contrast[scheme], (path) => path.startsWith('ki.contrast-more.')),
      densityLayers.get('default'),
    );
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
      const resolved = await dictionary(
        density === 'default'
          ? input
          : combineLayers(input, densitySeed, densityLayers.get(density)),
      );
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

  const declarations = combineSchemes(compositions);
  const levels = DENSITIES.map((level) => ({
    level,
    declarations: combineSchemes({
      light: levelCompositions.light[level],
      dark: levelCompositions.dark[level],
    }),
  }));
  const profiles = {};
  for (const scheme of SCHEMES) {
    for (const density of densities)
      nativeProfiles(profiles, dictionaries[scheme][density], known, scheme, density);
  }
  const css = renderConsumerStylesheet(declarations, levels);
  const failures = checkConsumerStylesheet(css, paths.css);
  if (failures.length) {
    throw new Error(
      failures.map(({ token, fix }) => (token ? `${token}: ${fix}` : fix)).join('\n'),
    );
  }

  const compiled = { version: 1, name: config.name, profiles };
  await mkdir(dirname(paths.css), { recursive: true });
  await mkdir(dirname(paths.compiled), { recursive: true });
  await writeFile(paths.css, css);
  await writeFile(paths.compiled, `${JSON.stringify(compiled)}\n`);
  return compiled;
}
