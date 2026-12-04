import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';

import { generateGenUiMap } from './genui-map.mjs';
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
const themeArtifacts = new Set(['theme-types.ts', 'contrast-endpoints.ts']);
await mkdir(generated, { recursive: true });
const contracts = generateContract(cem, docs, manifest);
Object.assign(contracts, generateGenUiMap(cem, manifest, contracts));
const paths = Object.fromEntries(
  Object.entries(sharedAliases).map(([name, file]) => [
    name,
    [relative(fileURLToPath(generated), file.replaceAll(/\.mjs$/gu, '.d.mts'))],
  ]),
);
// The build resolves and verifies each glyph's JavaScript by name. Its shared
// empty declaration is the type target for every side-effect registration.
paths['#kimen-glyph/*'] = ['../../../elements/icons/_glyph.d.ts'];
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
for (const file of await readdir(generated)) {
  if (
    file.endsWith('.ts') &&
    !themeArtifacts.has(file) &&
    !Object.hasOwn(contracts, file.slice(0, -3))
  ) {
    await rm(new URL(file, generated));
  }
}
