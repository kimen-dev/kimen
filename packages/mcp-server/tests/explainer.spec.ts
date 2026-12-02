// @spec:274-animation-explainer
// @spec:272-scenes-code-ai
// @spec:292-animation-text-fit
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
      warnings: [],
      errors: ['scenes[1].data.items needs 2 to 6 items (got 1)'],
    });
    const unknown = await server.client.callTool({
      ...tool,
      arguments: {
        spec: {
          ...piece,
          scenes: [process, { type: 'unknown', data: 7, say: [null], color: 'blue' }],
        },
      },
    });
    expect(unknown.structuredContent).toEqual({
      ok: false,
      warnings: [],
      errors: [
        'scenes[1].type must name a supported scene type',
        'scenes[1].color is not a scene field',
        'scenes[1].data must be an object',
        'scenes[1].say[0] must be a sentence',
      ],
    });
    const valid = await server.client.callTool({ ...tool, arguments: { spec: piece } });
    expect(valid.structuredContent).toEqual({ ok: true, errors: [], warnings: [] });
  } finally {
    await server.close();
  }
});

it('S38 renders the authored return heading in a Spanish MCP storyboard', async () => {
  const server = await connect();
  try {
    const result = await server.client.callTool({
      name: 'render_storyboard',
      arguments: {
        format: 'svg',
        spec: {
          ...piece,
          title: 'Pila de llamadas',
          locale: 'es',
          scenes: [
            {
              type: 'call-stack',
              data: {
                code: ['inicio()', 'return 1'],
                frames: ['inicio()', 'valor()'],
                stackTitle: 'Pila',
                returns: ['1'],
                returnsLabel: 'Retornos',
                result: 'Resultado 1',
              },
              say: ['Inicio', 'Llamada', 'Retorno', 'Fin'],
            },
          ],
        },
      },
    });
    expect(result.isError).toBeFalsy();
    const frames = result.structuredContent?.frames as { svg: string }[];
    expect(frames.at(-1)?.svg).toContain('>Retornos</text>');
  } finally {
    await server.close();
  }
});

it('S5 reports estimated fit warnings with indexed explainer paths', async () => {
  const server = await connect();
  try {
    const spec = {
      ...piece,
      scenes: [
        process,
        { ...process, data: { items: [{ label: 'W'.repeat(60) }, { label: 'Done' }] } },
      ],
    };
    const result = await server.client.callTool({
      name: 'validate_explainer',
      arguments: { spec },
    });
    expect(result.structuredContent).toMatchObject({
      ok: true,
      errors: [],
      warnings: [{ path: 'scenes[1].data.items[0].label', estimated: true }],
    });
  } finally {
    await server.close();
  }
});
