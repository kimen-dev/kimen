import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { assertNativeProps, generateContract } from '../../scripts/native-contract.mjs';
import { checkSharedLogic } from '../../scripts/shared-logic.mjs';

function verifyContract() {
  const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
  const manifest = read('../../native-components.json');
  const components = read('../../../elements/generated/custom-elements.json');
  const docs = read('../../../elements/generated/docs.json');
  const contracts = generateContract(components, docs, manifest);
  const contract = contracts['ki-button'];
  assert.match(contract, /onKiChange\?: \(detail: \{ selected: boolean \}\) => void/u);
  assert.match(contract, /start\?: ReactNode/u);
  assert.match(contract, /loadingLabel\?: string/u);
  assert.match(contract, /variant\?: "ghost" \| "outline"/u);
  assert.match(contract, /loadingLabel: "Loading"/u);
  assert.match(contract, /When NOT to use:/u);
  assert.match(contracts['ki-icon-button'], /selectedSlot\?: ReactNode/u);
  assert.doesNotMatch(contract, /commandfor\?:/u);
}

function verifyInventory(root) {
  const contract = join(root, 'contract.ts');
  const implementation = join(root, 'button.ts');
  const check = () =>
    assertNativeProps({
      contract,
      implementation,
      name: 'KiButton',
      compilerOptions: { types: [], lib: ['lib.es2022.d.ts'], skipLibCheck: true },
    });
  writeFileSync(contract, 'export interface KiButtonProps { tone?: "neutral" | "danger" }\n');
  assert.throws(check, /implementation/u);
  for (const props of [
    '{ tone: string }',
    '{ tone?: "neutral" | "danger"; extra?: string }',
    'any',
  ]) {
    writeFileSync(
      implementation,
      `export type KiButtonProps = ${props};\nexport const KiButton = (_props: KiButtonProps) => null;\n`,
    );
    assert.throws(check, /does not match/u);
  }
  writeFileSync(
    implementation,
    'import type { KiButtonProps } from "./contract.js";\nexport type { KiButtonProps };\nexport const KiButton = (_props: KiButtonProps) => null;',
  );
  assert.doesNotThrow(check);
}

function verifySharedLogic(root) {
  const entry = join(root, 'source.ts');
  const helper = join(root, 'helper.ts');
  const check = () => checkSharedLogic({ roots: [entry], sourceRoots: [root] });
  writeFileSync(entry, 'export { value } from "./helper.js";\n');
  writeFileSync(helper, 'export const value = 2;');
  assert.doesNotThrow(check);
  for (const badSource of [
    'export const value = document.body;',
    'import type { Component } from "@stencil/core"; export type { Component };',
  ]) {
    writeFileSync(helper, badSource);
    assert.throws(check, /document|Stencil/u);
  }
  for (const directive of ['// @ts-nocheck', '/* eslint-disable no-undef */']) {
    writeFileSync(helper, `${directive}\nexport const value = document.body;`);
    assert.throws(check, /suppression/u);
  }
}

const root = mkdtempSync(join(tmpdir(), 'kimen-native-foundation-'));
try {
  const check = { contract: verifyContract, inventory: verifyInventory, shared: verifySharedLogic };
  check[process.argv[2]](root);
} finally {
  rmSync(root, { force: true, recursive: true });
}
