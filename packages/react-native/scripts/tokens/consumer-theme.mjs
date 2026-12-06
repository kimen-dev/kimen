import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { getColor } from '#kimen-build/style-dictionary-color';
import { cssColorString, resolvedColorMix } from '../../../tokens/theme-checker/color-value.mjs';
import schema from '../../src/generated/consumer-theme-schema.json' with { type: 'json' };
import { createGroup, createTheme } from '../../src/theme-data.ts';
import { projectNativeProfile } from './project-native-profile.mjs';
import { profileKeyHash, splitThemeData } from './profile-data.mjs';

const {
  referenceTheme,
  components,
  profileIds,
  nativeOnly,
  textareaAppearance,
  nullable,
  publicTokenHash,
} = schema;
const load = createRequire(import.meta.url);
const sections = ['semantic', ...components];

function tokenOwners() {
  // Read only the inventory from the shipped registry. All public values
  // in the result come from the compiled application profiles.
  const reference = `./theme/${referenceTheme}`;
  const semantic = load(`${reference}.js`).selectNativeTheme().tokens;
  return Object.fromEntries([
    ...Object.keys(semantic).map((name) => [name, 'semantic']),
    ...components.flatMap((tag) =>
      Object.keys(load(`${reference}/${tag}.js`).tokens.select({})).map((name) => [name, tag]),
    ),
  ]);
}
const aliases = Object.entries(textareaAppearance);
function projectColor(value) {
  const resolved = resolvedColorMix(value);
  if (resolved !== value) return resolved;
  const color = getColor({ $value: value }, { usesDtcg: true });
  return color.isValid() ? cssColorString(color.toRgbString(), () => color.toHexString()) : value;
}
const namePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

let owners;

function compile(compiled) {
  if (compiled?.version !== 1)
    throw new Error('Unsupported compiled consumer theme version. Use version 1.');
  if (typeof compiled.name !== 'string' || !namePattern.test(compiled.name))
    throw new Error('Compiled consumer theme requires a lowercase, hyphen-separated name.');
  owners ??= tokenOwners();
  const names = Object.keys(owners);
  const included = new Set(names.map((name) => textareaAppearance[name] ?? name));
  const required = names.filter((name) => !nullable.includes(name));
  const variants = {};
  for (const id of profileIds) {
    const profile = compiled.profiles?.[id];
    if (!profile || typeof profile !== 'object' || Array.isArray(profile))
      throw new Error(`Incomplete compiled consumer theme: missing profile ${id}.`);
    const keys = Object.keys(profile);
    if (profileKeyHash(keys) !== publicTokenHash) {
      const missing = [...included].find(
        (name) => !Object.hasOwn(nativeOnly, name) && !Object.hasOwn(profile, name),
      );
      throw new Error(
        `Incomplete compiled consumer theme: ${id} is missing ${missing ?? 'the expected public token set'}.`,
      );
    }
    const tokenValue = (name) => {
      const entry = profile[name] ?? nativeOnly[name];
      if (
        !entry ||
        !Object.hasOwn(entry, 'value') ||
        entry.value == null ||
        (entry.type !== null && typeof entry.type !== 'string')
      ) {
        throw new Error(`Invalid or missing token ${name}`);
      }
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
      );
      for (const [name, source] of aliases) composition.tokens[name] = composition.tokens[source];
      for (const name of required) {
        if (composition.tokens[name] == null) throw new Error(`Token ${name} has no native value`);
      }
      variants[id] = composition;
    } catch (error) {
      throw new Error(`Invalid compiled consumer theme profile ${id}: ${error.message}`, {
        cause: error,
      });
    }
  }
  const [semantic, ...groups] = splitThemeData(variants, owners, sections);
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
    theme: createTheme(identity, semantic),
    groups: groups.map(([tag, data]) => createGroup(identity, tag, data)),
  };
}

const declarations = "from '@kimen/react-native/theme';\n";

/** Emit independent provider inputs using the same profile selection as built-in themes. */
export function nativeThemeModules(compiled) {
  const { identity, semantic, groups } = compile(compiled);
  const runtime = readFileSync(new URL('./native-theme-runtime.mjs', import.meta.url), 'utf8');
  return new Map([
    ['runtime.mjs', runtime],
    [
      'theme.mjs',
      `import { createTheme } from './runtime.mjs';\nexport const theme = createTheme(${JSON.stringify(identity)}, ${JSON.stringify(semantic)});\n`,
    ],
    [
      'theme.d.mts',
      `import type { NativeConsumerThemeId, NativeThemeSource } ${declarations}export const theme: NativeThemeSource<NativeConsumerThemeId>;\n`,
    ],
    ...groups.flatMap(([tag, data]) => [
      [
        `${tag}.mjs`,
        `import { createGroup } from './runtime.mjs';\nexport const tokens = createGroup(${JSON.stringify(identity)}, ${JSON.stringify(tag)}, ${JSON.stringify(data)});\n`,
      ],
      [
        `${tag}.d.mts`,
        `import type { NativeConsumerThemeId, NativeTokenGroup } ${declarations}export const tokens: NativeTokenGroup<NativeConsumerThemeId>;\n`,
      ],
    ]),
  ]);
}
