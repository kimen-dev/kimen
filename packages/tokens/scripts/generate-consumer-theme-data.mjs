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
  const data = {
    defaults,
    dark: await variant(dark),
    densities: Object.fromEntries(
      await Promise.all(
        DENSITIES.map(async (level) => [level, await variant(withDensity(light, level))]),
      ),
    ),
    publicPaths: lightDictionary.allTokens
      .filter(({ name }) => publicNames.has(`--${name}`))
      .map(({ path }) => path.join('.')),
    inherited: [...inherited],
  };
  await writeFile(
    new URL('../dist/consumer-theme-data.br', import.meta.url),
    brotliCompressSync(JSON.stringify(data)),
  );
}
