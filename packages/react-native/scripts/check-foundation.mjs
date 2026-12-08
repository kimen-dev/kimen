import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

import {
  assertBuiltNativeExport,
  assertNativeDefaults,
  assertNativeProps,
  generateContract,
  nativeExports,
} from './native-contract.mjs';
import { checkNativeTraceability } from './native-traceability.mjs';
import { checkSharedLogic, nativeRoot } from './shared-logic.mjs';

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const manifest = read('../native-components.json');
const readComponents = () =>
  generateContract(
    read('../../elements/generated/custom-elements.json'),
    read('../../elements/generated/docs.json'),
    manifest,
  );

function checkContract() {
  const pkg = read('../package.json');
  const actual = Object.fromEntries(
    Object.entries(pkg.exports).filter(([name]) => name.startsWith('./ki-')),
  );
  if (JSON.stringify(nativeExports(manifest)) !== JSON.stringify(actual)) {
    throw new Error('Public native component entries must match the manifest');
  }
  const config = ts.getParsedCommandLineOfConfigFile(
    join(nativeRoot, 'tsconfig.json'),
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
      },
    },
  );
  for (const [tag, source] of Object.entries(readComponents())) {
    const contract = join(nativeRoot, 'src/generated', `${tag}.ts`);
    if (readFileSync(contract, 'utf8') !== source) throw new Error(`Stale native contract ${tag}`);
    const implementation = join(nativeRoot, 'src', `${tag}.tsx`);
    if (manifest[tag].status === 'planned') {
      if (existsSync(implementation))
        throw new Error(`Mark ${tag} landed with its native implementation`);
      continue;
    }
    const name = tag
      .split('-')
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join('');
    assertNativeProps({ contract, implementation, name, compilerOptions: config.options });
    assertNativeDefaults({ implementation, name, tag });
    assertBuiltNativeExport({ file: join(nativeRoot, pkg.exports[`./${tag}`].default), name });
    for (const artifact of Object.values(pkg.exports[`./${tag}`])) {
      if (!existsSync(join(nativeRoot, artifact)))
        throw new Error(`Missing native entry artifact ${artifact}`);
    }
  }
}

if (process.argv[2] === 'shared') {
  checkSharedLogic();
  console.log('GATE native shared logic: PASS');
} else if (process.argv[2] === 'traceability') {
  checkNativeTraceability(manifest);
  console.log('GATE native traceability: PASS');
} else {
  checkContract();
  console.log('GATE native contract parity: PASS');
}
