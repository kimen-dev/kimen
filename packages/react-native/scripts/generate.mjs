import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';

import { generateGenUiMap } from './genui-map.mjs';
import { generateContract } from './native-contract.mjs';
import { sharedAliases } from './shared-logic.mjs';

const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [cem, docs, manifest] = await Promise.all([
  read('../../elements/generated/custom-elements.json'),
  read('../../elements/generated/docs.json'),
  read('../native-components.json'),
]);
const generated = new URL('../src/generated/', import.meta.url);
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
const packagePath = new URL('../package.json', import.meta.url);
const pkg = await read('../package.json');
pkg.exports = Object.fromEntries(
  Object.entries(pkg.exports).filter(([name]) => !name.startsWith('./theme/')),
);
const themes = ['onmars', 'material3'];
for (const theme of themes) {
  const register = (subpath) => {
    paths[`@kimen/react-native/theme/${subpath}`] = [`./tokens/${subpath}.ts`];
    pkg.exports[`./theme/${subpath}`] = {
      types: `./dist/types/react-native/src/generated/tokens/${subpath}.d.ts`,
      import: `./dist/theme/${subpath}.js`,
    };
  };
  register(theme);
  for (const tag of Object.keys(manifest)) {
    register(`${theme}/${tag}`);
  }
}
await Promise.all([
  writeFile(packagePath, JSON.stringify(pkg, null, 2) + '\n'),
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
    file !== 'theme-types.ts' &&
    !Object.hasOwn(contracts, file.slice(0, -3))
  ) {
    await rm(new URL(file, generated));
  }
}
