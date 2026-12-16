// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { getBlock, listBlocks, validateUiSpec } from '../src/index.js';

declare global {
  interface ImportMeta {
    glob<T>(
      pattern: string,
      options: { query: '?raw'; import: 'default'; eager: true },
    ): Record<string, T>;
  }
}

const pages = import.meta.glob<string>('../../../site/docs/src/content/docs/blocks/*.mdx', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const docs = Object.fromEntries(
  Object.entries(pages).map(([path, page]) => [path.slice(path.lastIndexOf('/') + 1), page]),
);
const blocks = listBlocks();

beforeEach(() => {
  const icons = blocks.flatMap((block) => block.icons);
  vi.stubGlobal(
    Symbol.for('kimen.icon-registry.v1'),
    new Map(icons.map((icon) => [icon, '<path />'])),
  );
});
afterEach(() => vi.unstubAllGlobals());

it.each(blocks)('publishes the $id example on its own linked page', ({ id }) => {
  expect(docs['index.mdx']).toContain(`](./${id}/)`);
  expect(docs[`${id}.mdx`]).toContain('## For agents');
  expect(docs[`${id}.mdx`]).toContain(`<BlockExample id="${id}" />`);
});

it.each(blocks)('validates the published $id JSON and its embedded preview', ({ id }) => {
  const block = getBlock(id);
  if (block === undefined) throw new Error(`Unknown block ${id}`);

  const example = JSON.parse(JSON.stringify(block.example)) as typeof block.example;
  expect(validateUiSpec(example, { allowedUrlOrigins: [] })).toMatchObject({
    ok: true,
    issues: [],
  });
  expect(
    validateUiSpec(
      { ...example, root: { component: 'div', slots: { '': [example.root] } } },
      { allowedUrlOrigins: [] },
    ),
  ).toMatchObject({ ok: true, issues: [] });
});
