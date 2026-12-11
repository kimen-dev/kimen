import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';

import { checkRegistrationClosure, prepareRegistrationClosure } from './registration-closure.mjs';

// The loader is a build output, so the scripts typecheck (which runs before
// the build in CI) must not resolve it statically. The type mirrors the
// declaration that write-loader.mjs emits.
const loaderEntry = '../loader/with-dependencies.js';
const { defineWithDependencies } = (await import(/* @vite-ignore */ loaderEntry)) as {
  defineWithDependencies(tags: readonly string[]): Promise<void>;
};

const loaderModule = '../loader/index.js';
const { closure: loaderClosure } = (await import(/* @vite-ignore */ loaderModule)) as {
  closure(tags: Iterable<string>, skip?: (tag: string) => boolean): string[];
};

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

it('gives the loader and the registration helper one dependency graph', () => {
  stubRegistry();
  const registration = readFileSync(
    new URL('../loader/with-dependencies.js', import.meta.url),
    'utf8',
  );
  expect(registration).not.toContain('ki-');
  const pending = loaderClosure(['ki-dialog']);
  expect(pending.at(-1)).toBe('ki-dialog');
  expect([...pending].sort()).toEqual(['ki-button', 'ki-dialog', 'ki-icon']);
  expect(loaderClosure(['ki-dialog'], (tag) => tag === 'ki-icon').sort()).toEqual([
    'ki-button',
    'ki-dialog',
  ]);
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
    expect(() => checkRegistrationClosure(directory, eager, { managed })).not.toThrow();
    writeFileSync(path, source.replaceAll('componentWillRender', 'unused'));
    expect(() => checkRegistrationClosure(directory, eager, { managed })).toThrow(
      'ki-owner declares parent-managed ki-child without a lifecycle registration',
    );
    writeFileSync(path, source.replaceAll('child.defineCustomElement()', 'child'));
    expect(() => checkRegistrationClosure(directory, eager, { managed })).toThrow(
      'ki-owner declares parent-managed ki-child without a lifecycle registration',
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

it.each([
  ['object property', "const tags = { calendar: 'ki-calendar' } as const;", 'tags.calendar'],
  [
    'interpolated template',
    "const tags = { calendar: 'calendar' } as const;",
    '`ki-${tags.calendar}`',
  ],
  ['concatenation', "const name = 'calendar';", "'ki-' + name"],
  [
    'partly unresolved ternary',
    "declare const dynamic: string; const native = 'div';",
    'Math.random() ? native : dynamic',
  ],
])('rejects a render tag outside its recorded closure through %s', (_form, setup, expression) => {
  const directory = mkdtempSync(join(tmpdir(), 'kimen-render-tag-'));
  const root = join(directory, 'ki-owner');
  mkdirSync(root);
  try {
    writeFileSync(
      join(root, 'ki-owner.tsx'),
      `${setup}\nexport function render() { return h(${expression}, null); }`,
    );
    const graph = new Map<string, string[]>([
      ['ki-owner', []],
      ['ki-calendar', []],
    ]);
    expect(() => checkRegistrationClosure(directory, graph)).toThrow(
      /renders ki-calendar outside the closure|unresolved render tag/iu,
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

it('requires a complete review for each unresolved site and checks its tags against the closure', () => {
  const directory = mkdtempSync(join(tmpdir(), 'kimen-render-review-'));
  const root = join(directory, 'ki-owner');
  mkdirSync(root);
  try {
    writeFileSync(
      join(root, 'ki-owner.tsx'),
      [
        'declare const props: { tag: string };',
        'declare const internal: boolean;',
        "export const render = () => h(internal ? props.tag : 'div', null);",
      ].join('\n'),
    );
    const graph = new Map<string, string[]>([
      ['ki-owner', []],
      ['ki-child', []],
    ]);
    const reviews = (tags: string[]) => ({
      'ki-owner/ki-owner.tsx': { "internal ? props.tag : 'div'": tags },
    });
    const check = prepareRegistrationClosure(directory, graph.keys());
    expect(() => check(graph)).toThrow('unresolved render tag');
    expect(() => check(graph, { reviews: reviews(['ki-child']) })).toThrow('unresolved render tag');
    expect(() => check(graph, { reviews: reviews(['ki-child', 'div']) })).toThrow(
      'renders ki-child outside the closure',
    );
    graph.set('ki-owner', ['ki-child']);
    expect(() => check(graph, { reviews: reviews(['ki-child', 'div']) })).not.toThrow();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
