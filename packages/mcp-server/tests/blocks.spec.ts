// @spec:256-catalog-blocks
import { getBlock, listBlocks, prepareUiSpec } from '@kimen/catalog';
import { expect, it, vi } from 'vitest';

import { connect, textOf } from './harness.js';

it('S4 discovers closed block schemas and accepts the examples through validate and render', async () => {
  const connection = await connect();
  const { client } = connection;
  vi.stubGlobal(
    Symbol.for('kimen.icon-registry.v1'),
    new Map(listBlocks().flatMap(({ icons }) => icons.map((icon) => [icon, '<path />'] as const))),
  );
  try {
    const listed = await client.callTool({ arguments: {}, name: 'kimen_list_blocks' });
    expect(listed.structuredContent).toEqual({ blocks: listBlocks() });
    expect(JSON.parse(textOf(listed))).toEqual(listBlocks());
    for (const { id } of listBlocks()) {
      const result = await client.callTool({ arguments: { id }, name: 'kimen_get_block' });
      expect(result.isError, textOf(result)).not.toBe(true);
      const block = getBlock(id);
      if (block === undefined) throw new Error(`Missing block ${id}`);
      expect(result.structuredContent).toEqual(block);
      expect(JSON.parse(textOf(result))).toEqual(block);
      const schema = block.slotSchema;
      expect(schema['oneOf'] ?? schema['anyOf'] ?? [schema]).toEqual(
        expect.arrayContaining([expect.objectContaining({ additionalProperties: false })]),
      );
      const { example } = block;
      const validated = await client.callTool({
        arguments: { spec: example },
        name: 'kimen_validate_spec',
      });
      expect(validated.structuredContent).toEqual({ issueCount: 0, issues: [], ok: true });
      const rendered = await client.callTool({
        arguments: { spec: example },
        name: 'kimen_render_spec',
      });
      expect(rendered.isError).not.toBe(true);
      const prepared = prepareUiSpec(example, { requireBlockIds: true });
      if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
      expect(rendered.structuredContent).toEqual({ kimenSurface: { spec: prepared.spec } });
      expect(textOf(rendered)).toMatch(/ (?:h1|ki-page-header)\b/u);
    }
    const missing = await client.callTool({
      arguments: { id: 'unknown' },
      name: 'kimen_get_block',
    });
    expect(missing.isError).toBe(true);
  } finally {
    vi.unstubAllGlobals();
    await connection.close();
  }
});
