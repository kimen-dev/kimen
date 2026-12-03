// @spec:277-react-native-foundation
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import {
  assertBuiltNativeExport,
  assertNativeDefaults,
  assertNativeProps,
  generateContract,
} from './native-contract.mjs';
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

it('generates the inline host prop only for explicit manifest opt-ins', () => {
  const badge = manifest['ki-badge'];
  const reason = 'Render the badge as part of running text.';
  const optIn = {
    ...badge,
    hostMembers: { ...badge.hostMembers, inline: reason },
  };

  expect(generateContract(cem, docs, { 'ki-badge': badge })['ki-badge']).not.toContain('inline?:');
  const contract = generateContract(cem, docs, { 'ki-badge': optIn })['ki-badge'];
  expect(contract).toContain('inline?: boolean');
  expect(contract).toContain('inline: false');
  expect(contract).toContain(reason);
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'kimen-rn-contract-'));
  temporary.push(root);
  return root;
}

// This exercises four real compiler programs. Keep the fixture on the native
// ES library and allow headroom on a loaded hosted runner.
it('S2 detects missing implementations and actual exported prop drift', () => {
  const root = fixture();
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
  expect(check).toThrow('implementation');
  for (const props of [
    '{ tone: string }',
    '{ tone?: "neutral" | "danger"; extra?: string }',
    'any',
  ]) {
    writeFileSync(
      implementation,
      `export type KiButtonProps = ${props};\nexport const KiButton = (_props: KiButtonProps) => null;\n`,
    );
    expect(check).toThrow('does not match');
  }
  writeFileSync(
    implementation,
    'import type { KiButtonProps } from "./contract.js";\nexport type { KiButtonProps };\nexport const KiButton = (_props: KiButtonProps) => null;',
  );
  expect(check).not.toThrow();
}, 15_000);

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
  for (const directive of ['// @ts-nocheck', '/* eslint-disable no-undef */']) {
    writeFileSync(helper, `${directive}\nexport const value = document.body;`);
    expect(() => checkSharedLogic({ roots: [entry], sourceRoots: [root] })).toThrow('suppression');
  }
  writeFileSync(helper, 'export const value = 2;');
  expect(() => checkSharedLogic({ roots: [entry], sourceRoots: [root] })).not.toThrow();
});

it('S8 reads the existing glyph registration', async () => {
  const { getIcon } = await import('../dist/shared/icon-registry.js');
  await import(new URL('../../elements/icons/x.js', import.meta.url).href);
  expect(getIcon('x')).toContain('<path');
  expect(getIcon('unknown-kimen-glyph')).toBeUndefined();
});

it('retains reviewed React host event names and payload timing for form controls', () => {
  const select = cem.modules
    .flatMap((module) => module.declarations ?? [])
    .find((item) => item.tagName === 'ki-select');
  const exclusions = [
    ...(select.cssParts ?? []).map(({ name }) => `part:${name}`),
    ...(select.cssProperties ?? []).map(({ name }) => `css:${name}`),
    ...(select.members ?? [])
      .filter(({ kind }) => kind === 'method')
      .map(({ name }) => `method:${name}`),
  ];
  const payload = {
    type: '{ value: string }',
    firesWhen: 'After a user commits a different option.',
    reason: 'React host event mapped to native selection.',
  };
  const entry = {
    status: 'planned',
    exclusions: [{ members: exclusions, reason: 'Browser surface.' }],
    standardEvents: {
      change: payload,
      input: { ...payload, firesWhen: 'Before onChange when selection commits.' },
    },
  };
  const generated = generateContract(cem, docs, { 'ki-select': entry })['ki-select'];
  expect(generated).toContain('onChange?: (detail: { value: string }) => void');
  expect(generated).toContain('onInput?: (detail: { value: string }) => void');
  expect(generated).toContain('Before onChange when selection commits.');
  const inherited = generateContract(cem, docs, {
    'ki-select': { ...entry, standardEvents: { input: entry.standardEvents.input } },
  })['ki-select'];
  expect(inherited).toContain('onChange?: (detail: { value: string }) => void');
  expect(inherited).toContain('Before onChange when selection commits.');
});

function waveFixture(tag) {
  const component = cem.modules
    .flatMap((module) => module.declarations ?? [])
    .find((item) => item.tagName === tag);
  const members = [
    ...(component.cssParts ?? []).map(({ name }) => `part:${name}`),
    ...(component.cssProperties ?? []).map(({ name }) => `css:${name}`),
    ...(component.members ?? [])
      .filter(({ kind, privacy }) => kind === 'method' && privacy === 'public')
      .map(({ name }) => `method:${name}`),
  ];
  return {
    status: 'planned',
    exclusions: members.length ? [{ members, reason: 'Browser surface.' }] : [],
    portableDeclaration: `components/${tag}/${tag}.d.ts`,
  };
}

it('restores Intl library references flattened by Stencil', () => {
  const generated = generateContract(cem, docs, { 'ki-stat': waveFixture('ki-stat') })['ki-stat'];
  expect(generated).toContain('format?: Intl.NumberFormatOptions');
  expect(generated).toContain('deltaFormat?: Intl.NumberFormatOptions');
});

it('resolves chart declaration types through their portable sibling imports', () => {
  const generated = generateContract(cem, docs, { 'ki-chart': waveFixture('ki-chart') })[
    'ki-chart'
  ];
  expect(generated).toContain('hrefField?: ChartField');
  expect(generated).toContain('export interface ChartField');
  expect(generated).toMatch(/export type SimpleUnit = .*"acre".*"year".*\[number\]/u);
  expect(generated).toMatch(/tone: .*"success", "warning", "danger".*\[number\] \| 'none'/u);
  expect(generated).not.toContain('typeof chartUnits');
  expect(generated).not.toContain('stencil-public-runtime');
});

it('keeps the drawer event name and detail with a reviewed synchronous veto', () => {
  const event = {
    firesWhen: 'Before dismissal. Return false to leave the drawer open.',
    reason: 'The web close request can be cancelled synchronously.',
  };
  const entry = {
    ...waveFixture('ki-drawer'),
    cancellableEvents: { 'ki-close': event },
  };
  const generated = generateContract(cem, docs, { 'ki-drawer': entry })['ki-drawer'];
  expect(generated).toContain('onKiClose?: (detail: KiDrawerCloseDetail) => false | void');
  expect(generated).toContain(event.firesWhen);
  expect(generated).toContain('export interface KiDrawerCloseDetail');
  expect(generated).toContain('export type KiDrawerCloseReason');
  expect(generated).not.toContain('HTMLElement');
  expect(() =>
    generateContract(cem, docs, {
      'ki-drawer': { ...entry, cancellableEvents: { 'ki-missing': event } },
    }),
  ).toThrow('ki-missing');
});

it('uses reviewed native guidance for per-glyph imports', () => {
  const icon = generateContract(cem, docs, manifest)['ki-icon'];
  expect(icon).toContain('@kimen/react-native/icons/<name>');
  expect(icon).not.toContain('@kimen/elements');
});

it('S2 rejects local default drift and missing built named exports', () => {
  const root = fixture();
  const implementation = join(root, 'ki-button.tsx');
  writeFileSync(
    implementation,
    'export function KiButton({ disabled = true }) { return disabled; }',
  );
  expect(() =>
    assertNativeDefaults({ implementation, name: 'KiButton', tag: 'ki-button' }),
  ).toThrow('generated');
  writeFileSync(
    implementation,
    `import { resolveKiButtonProps } from './generated/ki-button.js';
    export function KiButton(props) {
      const resolved = resolveKiButtonProps(props);
      return resolved.variant && (props.disabled ?? true);
    }`,
  );
  expect(() =>
    assertNativeDefaults({ implementation, name: 'KiButton', tag: 'ki-button' }),
  ).toThrow('unresolved props');
  writeFileSync(
    implementation,
    `import { resolveKiButtonProps } from './generated/ki-button.js';
    export function KiButton(props) {
      const resolved = resolveKiButtonProps(props);
      return resolved.variant && Object.hasOwn(props, 'selected');
    }`,
  );
  expect(() =>
    assertNativeDefaults({ implementation, name: 'KiButton', tag: 'ki-button' }),
  ).not.toThrow();
  const file = join(root, 'entry.js');
  writeFileSync(file, 'const KiButton = () => null; export { KiButton as default };');
  expect(() => assertBuiltNativeExport({ file, name: 'KiButton' })).toThrow('named export');
  writeFileSync(file, 'const view = () => null; export { view as KiButton };');
  expect(() => assertBuiltNativeExport({ file, name: 'KiButton' })).not.toThrow();
});

it('can pass the authored open value directly to the disclosure hook', () => {
  const implementation = join(fixture(), 'ki-reasoning.tsx');
  writeFileSync(
    implementation,
    `import { resolveKiReasoningProps } from './generated/ki-reasoning.js';
    export function KiReasoning(props) {
      const resolved = resolveKiReasoningProps(props);
      return useDisclosure(props.open, resolved.open);
    }`,
  );
  expect(() =>
    assertNativeDefaults({ implementation, name: 'KiReasoning', tag: 'ki-reasoning' }),
  ).not.toThrow();
});

it('requires the native component marker and an executable test title for each reused row', async () => {
  const { testEvidence, requireEvidence } = await import('./native-traceability.mjs');
  const spec = '002-ki-button';
  const webOnly = testEvidence('// @spec:002-ki-button\nit("S1 runs", () => null);');
  const skip = testEvidence(
    '// @spec:002-ki-button\n// @native:ki-button\nit.skip("S1 skipped", () => null);',
  );
  const skippedSuite = testEvidence(
    '// @spec:002-ki-button\n// @native:ki-button\ndescribe.skip("suite", () => it("S1 skipped", () => null));',
  );
  const prose = testEvidence(
    '// @spec:002-ki-button\n// @native:ki-button\nit("prose mentions S1", () => null);',
  );
  expect(() =>
    requireEvidence([webOnly, skip, skippedSuite, prose], 'ki-button', spec, ['S1']),
  ).toThrow('S1');
  const native = testEvidence(
    '// @spec:002-ki-button\n// @native:ki-button\nit("S1 runs", () => null);',
  );
  expect(() => requireEvidence([native], 'ki-button', spec, ['S1'])).not.toThrow();
});

it('S1 uses native component guidance and documents supported button members', () => {
  const contracts = generateContract(cem, docs, manifest);
  for (const tag of ['ki-button', 'ki-icon-button', 'ki-icon', 'ki-spinner']) {
    expect(contracts[tag]).not.toMatch(/<a\s|\baria-[\w-]+|fieldset|shadow root|inline SVG/u);
  }
  expect(contracts['ki-button']).toContain('onNavigate');
  expect(contracts['ki-button']).toContain('`href` takes precedence over `toggle`.');
  expect(contracts['ki-icon-button']).toContain('expanded accessibility state');
});
