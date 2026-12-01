// @spec:275-animation-agent-tools
import { validateSceneSpec, sceneCatalog } from '@kimen/catalog/animation';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { connect, CONTAINED_FLAGS, type Connection, textOf } from './harness.js';

const processSpec = {
  type: 'process',
  data: {
    items: [
      { label: 'Code', note: 'You write it' },
      { label: 'Build', note: 'It is translated' },
      { label: 'Test', note: 'It is checked' },
      { label: 'Release', note: 'It ships' },
    ],
  },
  say: ['Four steps.', 'Build the code.', 'Test it.', 'Release it.', 'The marker shows progress.'],
};

describe('animation tools on the shipped stdio server', () => {
  let connection: Connection;
  beforeAll(async () => {
    connection = await connect({ nodeFlags: CONTAINED_FLAGS });
  });
  afterAll(() => connection.close());

  const call = (name: string, args?: Record<string, unknown>) =>
    connection.client.callTool({ name, ...(args ? { arguments: args } : {}) });

  it('S1 lists each generated scene by family and question', async () => {
    const result = await call('list_scenes');
    expect(result.structuredContent).toEqual({
      scenes: Object.values(sceneCatalog).map(({ descriptor }) => ({
        type: descriptor.id,
        family: descriptor.family,
        question: descriptor.question,
      })),
    });
    expect(result.isError).toBeFalsy();
    expect((await call('list_scenes', { extra: true })).isError).toBe(true);
  });

  it('S2 describes the complete Process contract with a valid example', async () => {
    const result = await call('describe_scene', { type: 'process' });
    const descriptor = sceneCatalog['process']?.descriptor;
    expect(result.structuredContent).toMatchObject({
      type: 'process',
      fields: descriptor?.fields,
      schedule: descriptor?.schedule,
      parts: descriptor?.parts,
      rules: [],
    });
    expect(validateSceneSpec(result.structuredContent?.example).ok).toBe(true);
  });

  it('S3 directs the caller to discovery for an unknown type', async () => {
    const result = await call('describe_scene', { type: 'invented-scene' });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('list_scenes');
  });

  it('S4 reports the exact catalog diagnostics for malformed scene data', async () => {
    const spec = { type: 'process', data: { items: [{}, { label: 'Ship' }] }, say: [] };
    const expected = validateSceneSpec(spec);
    expect(expected.errors.join()).toContain('data.items[0].label');
    expect((await call('validate_scene', { spec })).structuredContent).toEqual(expected);
    expect((await call('validate_scene', { spec: '}' })).structuredContent).toEqual(
      validateSceneSpec('}'),
    );
    expect((await call('validate_scene')).isError).toBe(true);
  });

  it('S5 renders the held frames deterministically under Node permissions', async () => {
    const args = { format: 'svg', spec: processSpec };
    const first = await call('render_storyboard', args);
    expect(first.isError).toBeFalsy();
    expect(JSON.parse(textOf(first))).toEqual(first.structuredContent);
    const frames = first.structuredContent?.frames as {
      say: string;
      svg: string;
      time: number;
    }[];
    expect(frames.map(({ say }) => say)).toEqual(processSpec.say);
    expect(frames.map(({ time }) => time)).toEqual([2.199, 3.899, 5.599, 7.399, 9.2]);
    for (const [index, frame] of frames.entries()) {
      await expect(frame.svg + '\n').toMatchFileSnapshot(
        `./fixtures/process-four-step-${String(index + 1)}.svg`,
      );
    }
    expect((await call('render_storyboard', args)).structuredContent).toEqual(
      first.structuredContent,
    );
    expect(connection.stderr()).toBe('');
  });

  it('S6 resolves theme and scheme tokens in standalone SVG and escapes spec text', async () => {
    const spec = {
      ...processSpec,
      say: ['<tag & "quote"> <tag>\u0000😀', ...processSpec.say.slice(1)],
    };
    const render = async (theme: string, scheme: string) => {
      const result = await call('render_storyboard', {
        spec: JSON.stringify(spec),
        format: 'svg',
        theme,
        scheme,
      });
      return (result.structuredContent?.frames as { svg: string }[])[0]?.svg;
    };
    const light = await render('onmars', 'light');
    const dark = await render('material3', 'dark');
    expect(light).toContain('&lt;tag &amp; &quot;quote&quot;&gt; &lt;tag&gt;�😀');
    expect(light).toContain('Instrument Sans');
    expect(dark).toContain('Roboto');
    expect(light).toMatch(/<rect[^>]+fill="#[a-f0-9]{6}"/iu);
    expect(dark?.match(/<rect[^>]+fill="([^"]+)"/u)?.[1]).not.toBe(
      light?.match(/<rect[^>]+fill="([^"]+)"/u)?.[1],
    );
    expect(dark).not.toMatch(/var\(|light-dark\(|<script/u);
    expect((await call('render_storyboard', { spec, format: 'jpeg' })).isError).toBe(true);
  });

  it('S7 returns validation errors without frames even for PNG', async () => {
    const spec = { ...processSpec, data: { items: [] } };
    for (const format of ['svg', 'png']) {
      const result = await call('render_storyboard', { spec, format });
      expect(result.structuredContent).toEqual(validateSceneSpec(spec));
    }
  });

  it('S8 explains how a valid PNG request is handled', async () => {
    const result = await call('render_storyboard', { spec: processSpec, format: 'png' });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('PNG needs the headless renderer');
    expect(result.structuredContent).not.toHaveProperty('frames');
  });

  it('S14 refuses custom types on the core server', async () => {
    const result = await call('validate_scene', {
      spec: { ...processSpec, type: 'acme/checkout' },
    });
    expect(result.structuredContent).toMatchObject({ ok: false });
    expect(textOf(result)).toContain('unknown type');
  });
});
