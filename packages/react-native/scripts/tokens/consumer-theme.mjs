import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { getColor } from '#kimen-build/style-dictionary-color';
import { cssColorString, resolvedColorMix } from '../../../tokens/theme-checker/color-value.mjs';
import schema from '../../src/generated/consumer-theme-schema.json' with { type: 'json' };
import { createGroup, createTheme } from './consumer-theme-runtime.mjs';
import { markdownHeadings, projectNativeProfile } from './project-native-profile.mjs';
import { splitThemeData } from './profile-data.mjs';

const {
  referenceTheme,
  components,
  profileIds,
  nativeOnly,
  textareaAppearance,
  overlayAliases,
  contrastBoundaries,
  nullable,
  webOnly,
  privateNative,
} = schema;
const load = createRequire(import.meta.url);
const sections = ['semantic', ...components];
const markdownHeadingKey = 'ki-markdown-heading-context';

function tokenInventory() {
  // Read only projected keys and supported relative representations from
  // the shipped registry. Theme values come from the compiled application.
  const reference = `./theme/${referenceTheme}`;
  const semantic = load(`${reference}.js`).selectNativeTheme().tokens;
  const entries = [
    ['semantic', semantic],
    ...components.map((tag) => [tag, load(`${reference}/${tag}.js`).tokens.select({})]),
  ];
  // A composite's group can carry tokens it composes (ki-form carries the card and
  // button paint); each token still belongs to the group its name starts with.
  const owners = {};
  for (const [owner, tokens] of entries) {
    for (const name of Object.keys(tokens)) {
      if (!Object.hasOwn(owners, name) || name.startsWith(`${owner}-`)) owners[name] = owner;
    }
  }
  const relative = {
    ratios: new Set(),
    percentages: new Set(['ki-button-inline-size']),
    numeric: new Set(),
  };
  for (const [, tokens] of entries) {
    for (const [name, value] of Object.entries(tokens)) {
      if (value && Object.hasOwn(value, 'em')) relative.ratios.add(name);
      if (typeof value === 'number') relative.numeric.add(name);
      if (typeof value === 'string' && value.endsWith('%')) relative.percentages.add(name);
    }
  }
  const internal = new Set(privateNative);
  const publicNames = new Set([
    ...Object.keys(owners).filter((name) => !internal.has(name)),
    ...webOnly,
  ]);
  return { owners, relative, publicNames };
}

function isTokenValue(value) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return (
    (Array.isArray(value) || prototype === Object.prototype || prototype === null) &&
    Object.values(value).every(isTokenValue)
  );
}

function checkProfile(profile, id, publicNames) {
  for (const name of publicNames) {
    if (!Object.hasOwn(profile, name))
      throw new Error(`Incomplete compiled consumer theme: ${id} is missing token ${name}.`);
    const entry = profile[name];
    if (
      !entry ||
      typeof entry !== 'object' ||
      Array.isArray(entry) ||
      !Object.hasOwn(entry, 'type') ||
      !Object.hasOwn(entry, 'value') ||
      (entry.type !== null && (typeof entry.type !== 'string' || entry.type === '')) ||
      entry.value == null ||
      !isTokenValue(entry.value)
    ) {
      throw new Error(`Invalid compiled consumer theme profile ${id}: invalid token ${name}.`);
    }
  }
  const extra = Object.keys(profile).find((name) => !publicNames.has(name));
  if (extra)
    throw new Error(`Invalid compiled consumer theme profile ${id}: unknown token ${extra}.`);
}

const projections = { ...textareaAppearance, ...overlayAliases };
const aliases = Object.entries(projections);
function projectColor(value) {
  const resolved = resolvedColorMix(value);
  if (resolved !== value) return resolved;
  const color = getColor({ $value: value }, { usesDtcg: true });
  return color.isValid() ? cssColorString(color.toRgbString(), () => color.toHexString()) : value;
}
const namePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

let inventory;

function compile(compiled) {
  if (compiled?.version !== 1)
    throw new Error('Unsupported compiled consumer theme version. Use version 1.');
  if (typeof compiled.name !== 'string' || !namePattern.test(compiled.name))
    throw new Error('Compiled consumer theme requires a lowercase, hyphen-separated name.');
  const { owners, relative, publicNames } = (inventory ??= tokenInventory());
  const names = Object.keys(owners);
  const included = new Set(names.map((name) => projections[name] ?? name));
  const required = names.filter((name) => !nullable.includes(name));
  const variants = {};
  for (const id of profileIds) {
    const profile = compiled.profiles?.[id];
    if (!profile || typeof profile !== 'object' || Array.isArray(profile))
      throw new Error(`Incomplete compiled consumer theme: missing profile ${id}.`);
    checkProfile(profile, id, publicNames);
    const tokenValue = (name) => {
      const entry = profile[name] ?? nativeOnly[name];
      if (!entry) throw new Error(`Missing token ${name}`);
      return entry.type === 'color' ? { ...entry, value: projectColor(entry.value) } : entry;
    };
    try {
      const composition = projectNativeProfile(
        {
          tokenValue,
          has: (name) => Object.hasOwn(profile, name) || Object.hasOwn(nativeOnly, name),
        },
        projectColor,
        included,
        relative,
        id.endsWith('/contrast-more'),
      );
      if (id.endsWith('/contrast-more')) {
        for (const name of contrastBoundaries) {
          if (included.has(name))
            composition.tokens[name] = composition.tokens['ki-outline-control'];
        }
      }
      for (const [name, source] of aliases) composition.tokens[name] = composition.tokens[source];
      for (const name of required) {
        if (composition.tokens[name] == null) throw new Error(`Token ${name} has no native value`);
      }
      composition.tokens[markdownHeadingKey] = markdownHeadings(tokenValue, composition.typography);
      variants[id] = composition;
    } catch (error) {
      throw new Error(`Invalid compiled consumer theme profile ${id}: ${error.message}`, {
        cause: error,
      });
    }
  }
  const [semantic, ...groups] = splitThemeData(
    variants,
    { ...owners, [markdownHeadingKey]: 'ki-markdown' },
    sections,
  );
  // Use projected content so separately generated modules agree on identity.
  const hash = createHash('sha256')
    .update(JSON.stringify([semantic, groups]))
    .digest('hex');
  return { identity: `consumer:${compiled.name}:${hash}`, semantic: semantic[1], groups };
}

/** Project resolved version 1 consumer profiles during the application's build. */
export function createNativeTheme(compiled) {
  const { identity, semantic, groups } = compile(compiled);
  return {
    theme: createTheme(referenceTheme, identity, semantic),
    groups: groups.map(([tag, data]) => createGroup(referenceTheme, identity, tag, data)),
  };
}

const declarations = "from '@kimen/react-native/build-theme';\n";

/** Emit independent provider inputs using the same profile selection as built-in themes. */
export function nativeThemeModules(compiled) {
  const { identity, semantic, groups } = compile(compiled);
  const runtime = readFileSync(new URL('./native-theme-runtime.mjs', import.meta.url), 'utf8');
  return new Map([
    ['runtime.mjs', runtime],
    [
      'theme.mjs',
      `import { createTheme } from './runtime.mjs';\nexport const theme = createTheme(${JSON.stringify(referenceTheme)}, ${JSON.stringify(identity)}, ${JSON.stringify(semantic)});\n`,
    ],
    [
      'theme.d.mts',
      `import type { NativeConsumerThemeSource } ${declarations}export const theme: NativeConsumerThemeSource;\n`,
    ],
    ...groups.flatMap(([tag, data]) => [
      [
        `${tag}.mjs`,
        `import { createGroup } from './runtime.mjs';\nexport const tokens = createGroup(${JSON.stringify(referenceTheme)}, ${JSON.stringify(identity)}, ${JSON.stringify(tag)}, ${JSON.stringify(data)});\n`,
      ],
      [
        `${tag}.d.mts`,
        `import type { NativeConsumerTokenGroup } ${declarations}export const tokens: NativeConsumerTokenGroup;\n`,
      ],
    ]),
  ]);
}
