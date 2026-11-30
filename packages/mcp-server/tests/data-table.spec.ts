import { afterAll, beforeAll, expect, it } from 'vitest';
import { type Connection, connect } from './harness.js';

let server: Connection;
beforeAll(async () => {
  server = await connect();
});
afterAll(async () => {
  await server.close();
});

it('describes the data grid and validates its closed column types', async () => {
  const described = await server.client.callTool({
    name: 'kimen_describe_component',
    arguments: { tag: 'ki-data-table' },
  });
  expect(described.isError).not.toBe(true);
  expect(described.structuredContent).toMatchObject({
    tag: 'ki-data-table',
    props: { columns: { required: true }, rows: { required: true }, 'page-size': { maximum: 100 } },
    actionDetails: {
      'ki-row-activate': { key: { type: 'string', maxLength: 128 } },
      'ki-selection-change': { keys: { type: 'string', maxLength: 128, maxItems: 100 } },
    },
  });
  const events = (described.structuredContent as { events: Record<string, string> }).events;
  expect(events['ki-selection-change']).toBeTruthy();
  expect(events['ki-row-activate']).toBeTruthy();
  for (const [type, ok] of [
    ['number', true],
    ['markup', false],
  ] as const) {
    const result = await server.client.callTool({
      name: 'kimen_validate_spec',
      arguments: {
        spec: {
          version: 1,
          root: {
            component: 'ki-data-table',
            props: {
              caption: 'Runs',
              columns: JSON.stringify([{ key: 'runs', label: 'Runs', type }]),
              rows: JSON.stringify([{ id: 'total', runs: 32 }]),
            },
          },
        },
      },
    });
    expect(result.structuredContent).toMatchObject({ ok });
  }
});
