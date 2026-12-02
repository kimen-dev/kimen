// @spec:277-react-native-foundation
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { assertNativeProps, generateContract } from './native-contract.mjs';
import { checkSharedLogic } from './shared-logic.mjs';

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const manifest = read('../native-components.json');
const cem = read('../../elements/generated/custom-elements.json');
const docs = read('../../elements/generated/docs.json');
const temporary = [];

afterEach(() => {
  for (const root of temporary.splice(0)) rmSync(root, { force: true, recursive: true });
});

it('S1 generates React casing, an enum, the typed detail, defaults and agent guidance', () => {
  const button = generateContract(cem, docs, manifest)['ki-button'];
  expect(button).toContain('onKiChange?: (detail: { selected: boolean }) => void');
  expect(button).toContain('loadingLabel?: string');
  expect(button).toContain('variant?: "ghost" | "outline"');
  expect(button).toContain('loadingLabel: "Loading"');
  expect(button).toContain('When NOT to use:');
  expect(button).toContain('start?: ReactNode');
  expect(button).not.toContain('commandfor?:');
  expect(generateContract(cem, docs, manifest)['ki-icon-button']).toContain(
    'selectedSlot?: ReactNode',
  );
});

it('rejects unknown exclusions even when they have a reason', () => {
  const button = manifest['ki-button'];
  const invalid = {
    ...manifest,
    'ki-button': {
      ...button,
      exclusions: [
        ...button.exclusions,
        { members: ['prop:typo'], reason: 'Inapplicable on native.' },
      ],
    },
  };
  expect(() => generateContract(cem, docs, invalid)).toThrow('prop:typo');
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'kimen-rn-contract-'));
  temporary.push(root);
  return root;
}

it('S2 detects missing implementations and actual exported prop drift', () => {
  const root = fixture();
  const contract = join(root, 'contract.ts');
  const implementation = join(root, 'button.ts');
  writeFileSync(contract, 'export interface KiButtonProps { tone?: "neutral" | "danger" }\n');
  expect(() => assertNativeProps({ contract, implementation, name: 'KiButton' })).toThrow(
    'implementation',
  );
  for (const props of [
    '{ tone: string }',
    '{ tone?: "neutral" | "danger"; extra?: string }',
    'any',
  ]) {
    writeFileSync(
      implementation,
      `export type KiButtonProps = ${props};\nexport const KiButton = (_props: KiButtonProps) => null;\n`,
    );
    expect(() => assertNativeProps({ contract, implementation, name: 'KiButton' })).toThrow(
      'does not match',
    );
  }
  writeFileSync(
    implementation,
    'import type { KiButtonProps } from "./contract.js";\nexport type { KiButtonProps };\nexport const KiButton = (_props: KiButtonProps) => null;',
  );
  expect(() => assertNativeProps({ contract, implementation, name: 'KiButton' })).not.toThrow();
});

it('S9 rejects DOM globals and forbidden transitive dependencies', () => {
  const root = fixture();
  const entry = join(root, 'source.ts');
  const helper = join(root, 'helper.ts');
  writeFileSync(entry, 'export { value } from "./helper.js";\n');
  for (const badSource of [
    'export const value = document.body;',
    'import type { Component } from "@stencil/core"; export type { Component };',
  ]) {
    writeFileSync(helper, badSource);
    expect(() => checkSharedLogic({ roots: [entry], sourceRoots: [root] })).toThrow(
      /document|Stencil/u,
    );
  }
  writeFileSync(helper, 'export const value = 2;');
  expect(() => checkSharedLogic({ roots: [entry], sourceRoots: [root] })).not.toThrow();
});

it('S7 reuses logical reading-order keyboard intent and S8 reads the existing glyph registration', async () => {
  const { getKeyboardIntent } = await import('../dist/shared/keyboard-intent.js');
  const { getIcon } = await import('../dist/shared/icon-registry.js');
  await import(new URL('../../elements/icons/x.js', import.meta.url).href);
  expect(getKeyboardIntent('ArrowLeft', 'horizontal', 'rtl')).toBe('next');
  expect(getIcon('x')).toContain('<path');
  expect(getIcon('unknown-kimen-glyph')).toBeUndefined();
});
