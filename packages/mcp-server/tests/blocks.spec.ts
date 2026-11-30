// @spec:256-catalog-blocks
import { expect, it } from 'vitest';

import { connect, textOf } from './harness.js';

it('S4 discovers closed block schemas and accepts the examples through validate and render', async () => {
  const connection = await connect();
  const { client } = connection;
  try {
    const listed = await client.callTool({ arguments: {}, name: 'kimen_list_blocks' });
    expect(listed.structuredContent).toMatchObject({
      blocks: [{ id: 'pricing' }, { id: 'settings' }, { id: 'states' }],
    });
    for (const id of ['states', 'settings', 'pricing']) {
      const result = await client.callTool({ arguments: { id }, name: 'kimen_get_block' });
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toMatchObject({
        example: { root: { block: id }, version: 1 },
        id,
        slotSchema: { additionalProperties: false },
      });
      const block = result.structuredContent as {
        example: { actions: string[]; root: Record<string, unknown> };
      };
      const spec = { ...block.example.root, actions: block.example.actions };
      const validated = await client.callTool({ arguments: { spec }, name: 'kimen_validate_spec' });
      expect(validated.structuredContent).toMatchObject({ ok: true });
      const rendered = await client.callTool({ arguments: { spec }, name: 'kimen_render_spec' });
      expect(rendered.isError).not.toBe(true);
      expect(rendered.structuredContent).toMatchObject({
        kimenSurface: { spec: { root: { component: 'main' } } },
      });
      expect(textOf(rendered)).toContain(' h1');
    }
    const missing = await client.callTool({
      arguments: { id: 'unknown' },
      name: 'kimen_get_block',
    });
    expect(missing.isError).toBe(true);
  } finally {
    await connection.close();
  }
});
