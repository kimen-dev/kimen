import { writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import { readNativeThemeDictionary, withDensity } from '../style-dictionary.config.mjs';
import { DENSITIES } from './theme-stylesheet.mjs';

// Keep the original values and paths so a consumer override also reaches
// inherited aliases, and native still sees DTCG composites instead of CSS.
function entries(dictionary) {
  return dictionary.allTokens.map(({ path, original, $type }) => [
    path.join('.'),
    original.$value,
    $type ?? null,
  ]);
}

function delta(base, variant) {
  const previous = new Map(base.map(([path, ...value]) => [path, JSON.stringify(value)]));
  return variant.filter(([path, ...value]) => previous.get(path) !== JSON.stringify(value));
}

export async function writeConsumerThemeData({ light, dark }, { publicNames, inherited }) {
  const lightDictionary = await readNativeThemeDictionary(light);
  const defaults = entries(lightDictionary);
  const variant = async (config) =>
    delta(defaults, entries(await readNativeThemeDictionary(config)));
  const types = [...new Set(defaults.map(([, , type]) => type))];
  // Store each path suffix once. The low bit records public membership, so
  // the compiler can rebuild the public path list without a second name table.
  let previousPath = [];
  const packedDefaults = lightDictionary.allTokens.map(({ path, name, original, $type }) => {
    let shared = 0;
    while (shared < path.length - 1 && path[shared] === previousPath[shared]) shared += 1;
    previousPath = path;
    const flags = (types.indexOf($type ?? null) << 1) | Number(publicNames.has(`--${name}`));
    return [shared, path.slice(shared).join('.'), original.$value, flags];
  });
  const data = {
    defaults: packedDefaults,
    types,
    dark: await variant(dark),
    densities: Object.fromEntries(
      await Promise.all(
        DENSITIES.map(async (level) => [level, await variant(withDensity(light, level))]),
      ),
    ),
    inherited: [...inherited],
  };
  await writeFile(
    new URL('../dist/consumer-theme-data.br', import.meta.url),
    brotliCompressSync(JSON.stringify(data)),
  );
}
