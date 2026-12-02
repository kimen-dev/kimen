import { statSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';

import { defineWithDependencies } from '../loader/with-dependencies.js';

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

it('defines conditional children loaded through optional component imports', async () => {
  const registry = stubRegistry();
  await defineWithDependencies(['ki-data-table']);
  expect(registry.has('ki-format-number')).toBe(true);
});
