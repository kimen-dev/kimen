import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';

import { defineWithDependencies } from '../loader/with-dependencies.js';
import { checkRegistrationClosure } from './registration-closure.mjs';

function stubRegistry() {
  const definitions = new Map<string, CustomElementConstructor>();
  vi.stubGlobal('HTMLElement', EventTarget);
  vi.stubGlobal('customElements', {
    get: (tag: string) => definitions.get(tag),
    define: (tag: string, component: CustomElementConstructor) => {
      if (definitions.has(tag)) throw new Error(`Duplicate definition for ${tag}`);
      definitions.set(tag, component);
    },
  });
  return definitions;
}

afterEach(() => vi.unstubAllGlobals());

it('keeps the emitted registration entry within 5 KB unpacked', () => {
  const entry = new URL('../loader/with-dependencies.js', import.meta.url);
  expect(statSync(entry).size).toBeLessThanOrEqual(5_000);
});

it('follows rendered dependencies and handles overlapping registration calls', async () => {
  const registry = stubRegistry();
  await Promise.all([
    defineWithDependencies(['ki-markdown', 'ki-markdown']),
    defineWithDependencies(['ki-code-block']),
  ]);
  expect([...registry.keys()]).toEqual(
    expect.arrayContaining(['ki-markdown', 'ki-code-block', 'ki-copy-button', 'ki-icon']),
  );
  expect(registry.has('ki-dialog')).toBe(false);
});

it('rejects unknown tags before defining any component', async () => {
  const registry = stubRegistry();
  await expect(defineWithDependencies(['ki-number-input', 'constructor'])).rejects.toThrow(
    'Unknown Kimen element: constructor',
  );
  expect(registry.size).toBe(0);
});

const supplementalEdges: Readonly<Record<string, readonly string[]>> = {
  'ki-chip-group': ['ki-tooltip'],
  'ki-dialog': ['ki-button'],
  'ki-markdown': ['ki-code-block', 'ki-divider', 'ki-link', 'ki-note'],
  'ki-segment': ['ki-tooltip'],
  'ki-sidebar-item': ['ki-tooltip'],
  'ki-table': ['ki-checkbox'],
  'ki-toaster': ['ki-button', 'ki-toast'],
};

const docs = JSON.parse(
  readFileSync(new URL('../generated/docs.json', import.meta.url), 'utf8'),
) as { components: { tag: string; dependencies: string[] }[] };
const compilerEdges = new Map(docs.components.map(({ tag, dependencies }) => [tag, dependencies]));

function closure(root: string): string[] {
  const pending = new Set([root]);
  for (const tag of pending) {
    for (const child of [...(compilerEdges.get(tag) ?? []), ...(supplementalEdges[tag] ?? [])]) {
      pending.add(child);
    }
  }
  return [...pending].sort();
}

const registrationCases = docs.components.map(({ tag }) => [tag, closure(tag)] as const);

it.each(registrationCases)('defines the exact eager closure for %s', async (tag, expected) => {
  const registry = stubRegistry();
  await defineWithDependencies([tag]);
  expect([...registry.keys()].sort()).toEqual(expected);
});

it('gates executable render sites without reading comment or documentation examples as edges', () => {
  const directory = mkdtempSync(join(tmpdir(), 'kimen-closure-'));
  const root = join(directory, 'ki-owner');
  mkdirSync(root);
  try {
    writeFileSync(
      join(root, 'ki-owner.tsx'),
      [
        '// <ki-comment />',
        "/** Example: h('ki-jsdoc'); */",
        "const guide = '<ki-documentation />';",
        "const Child = ['ki', 'child'].join('-');",
        'export const render = () => <Child />;',
      ].join('\n'),
    );
    const incomplete = new Map<string, string[]>([
      ['ki-owner', []],
      ['ki-child', []],
    ]);
    expect(() => checkRegistrationClosure(directory, incomplete)).toThrow(
      'renders ki-child outside the closure of ki-owner',
    );
    const complete = new Map(incomplete).set('ki-owner', ['ki-child']);
    expect(() => checkRegistrationClosure(directory, complete)).not.toThrow();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

it('requires a parent-managed child to be defined from the parent lifecycle', () => {
  const directory = mkdtempSync(join(tmpdir(), 'kimen-managed-'));
  const root = join(directory, 'ki-owner');
  mkdirSync(root);
  const path = join(root, 'ki-owner.tsx');
  const source = `class Owner {
    componentWillRender() {
      return import('../ki-child/ki-child').then((child) => child.defineCustomElement());
    }
    render() { return <ki-child />; }
  }`;
  const eager = new Map<string, string[]>([
    ['ki-owner', []],
    ['ki-child', []],
  ]);
  const managed = { 'ki-owner': ['ki-child'] };
  try {
    writeFileSync(path, source);
    expect(() => checkRegistrationClosure(directory, eager, managed)).not.toThrow();
    writeFileSync(path, source.replaceAll('componentWillRender', 'unused'));
    expect(() => checkRegistrationClosure(directory, eager, managed)).toThrow(
      'ki-owner declares parent-managed ki-child without a lifecycle registration',
    );
    writeFileSync(path, source.replaceAll('child.defineCustomElement()', 'child'));
    expect(() => checkRegistrationClosure(directory, eager, managed)).toThrow(
      'ki-owner declares parent-managed ki-child without a lifecycle registration',
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
