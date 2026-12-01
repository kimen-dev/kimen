// @spec:274-animation-explainer
import { expect, it } from 'vitest';

import { connect } from './harness.js';

const process = {
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Build' }] },
  say: ['Code is ready', 'The code gets built', 'Done'],
};
const piece = {
  title: 'Release',
  frame: { aspect: '16:9', fps: 30 },
  scenes: [process, { ...process, transition: 'fade' }],
};

it('S11 returns an indexed explainer diagnostic over stdio', async () => {
  const server = await connect();
  try {
    const spec = {
      ...piece,
      scenes: [process, { ...process, data: { items: [{ label: 'Release' }] } }],
    };
    const tool = { name: 'validate_explainer' };
    const invalid = await server.client.callTool({ ...tool, arguments: { spec } });
    expect(invalid.structuredContent).toEqual({
      ok: false,
      errors: ['scenes[1].data.items needs 2 to 6 items (got 1)'],
    });
    const valid = await server.client.callTool({ ...tool, arguments: { spec: piece } });
    expect(valid.structuredContent).toEqual({ ok: true, errors: [] });
  } finally {
    await server.close();
  }
});
