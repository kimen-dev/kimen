import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';

import { generateContract } from './native-contract.mjs';
import { sharedAliases } from './shared-logic.mjs';
import { nativeThemeEntries } from './tokens/theme-entries.mjs';

const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [cem, docs, manifest] = await Promise.all([
  read('../../elements/generated/custom-elements.json'),
  read('../../elements/generated/docs.json'),
  read('../native-components.json'),
]);
const generated = new URL('../src/generated/', import.meta.url);
await mkdir(generated, { recursive: true });
const contracts = generateContract(cem, docs, manifest);
const paths = Object.fromEntries(
  Object.entries(sharedAliases).map(([name, file]) => [
    name,
    [relative(fileURLToPath(generated), file.replaceAll(/\.mjs$/gu, '.d.mts'))],
  ]),
);
paths['#kimen-glyph/*'] = ['../../../elements/icons/*.js'];
for (const subpath of nativeThemeEntries(Object.keys(manifest))) {
  paths[`@kimen/react-native/theme/${subpath}`] = [`./tokens/${subpath}.ts`];
}
await Promise.all([
  ...Object.entries(contracts).map(([tag, source]) =>
    writeFile(new URL(`${tag}.ts`, generated), source),
  ),
  writeFile(
    new URL('shared-paths.json', generated),
    JSON.stringify({ compilerOptions: { paths } }, null, 2) + '\n',
  ),
]);
// The following tsc step emits all theme declarations from the current sources.
await rm(new URL('../dist/types/react-native/src/generated/tokens/', import.meta.url), {
  recursive: true,
  force: true,
});
for (const file of await readdir(generated)) {
  if (
    file.endsWith('.ts') &&
    file !== 'theme-types.ts' &&
    !Object.hasOwn(contracts, file.slice(0, -3))
  ) {
    await rm(new URL(file, generated));
  }
}
