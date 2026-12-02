// @spec:275-animation-agent-tools
// @spec:292-animation-text-fit
import { type SceneField, validateSceneSpec, sceneCatalog } from '@kimen/catalog/animation';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only fixture shared with the browser parity test.
import processSpec from '../../animation/browser-tests/fixtures/references/process/four-items/spec.json';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only Node fit report types.
import type {
  SceneTextCapacity,
  SceneTextFitWarning,
} from '../../animation/src/storyboard/text-fit-report.js';
import { connect, CONTAINED_FLAGS, type Connection, textOf } from './harness.js';

function textPaths(field: SceneField, path: string): string[] {
  if (field.kind === 'list') return textPaths(field.item, `${path}[]`);
  if (field.kind === 'object')
    return Object.entries(field.fields).flatMap(([key, child]) =>
      textPaths(child, `${path}.${key}`),
    );
  return field.kind === 'text' && !field.enum ? [path] : [];
}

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

  it.each([
    ['things', 'things-and-quantities', 8],
    ['ideas', 'ideas-and-language', 8],
  ])('S17 filters %s using the canonical %s family', async (alias, canonical, count) => {
    const filtered = await call('list_scenes', { family: canonical });
    const scenes = filtered.structuredContent?.scenes as { family: string }[];
    expect(scenes).toHaveLength(count);
    expect(new Set(scenes.map(({ family }) => family))).toEqual(new Set([canonical]));
    expect((await call('list_scenes', { family: alias })).structuredContent).toEqual(
      filtered.structuredContent,
    );
  });

  it('S2 describes every opted-in scene with a valid matching example', async () => {
    expect(Object.keys(sceneCatalog)).toContain('process');
    expect(Object.keys(sceneCatalog)).toHaveLength(52);
    for (const { descriptor } of Object.values(sceneCatalog)) {
      const { id, ...fields } = descriptor;
      const result = await call('describe_scene', { type: id });
      expect(result.structuredContent).toMatchObject({
        type: id,
        ...fields,
        rules: descriptor.rules ?? [],
        example: { type: id },
      });
      expect(validateSceneSpec(result.structuredContent?.example)).toMatchObject({
        ok: true,
        errors: [],
      });
      const paths = textPaths({ kind: 'object', fields: descriptor.fields }, 'data');
      const fit: unknown = result.structuredContent?.textFit;
      const described = typeof fit === 'object' && fit !== null ? Object.keys(fit) : [];
      expect(described, id).toEqual(expect.arrayContaining(paths));
    }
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
    expect((await call('validate_scene', { spec })).structuredContent).toEqual({
      ...expected,
      warnings: [],
    });
    expect((await call('validate_scene', { spec: '}' })).structuredContent).toEqual({
      ...validateSceneSpec('}'),
      warnings: [],
    });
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
      expect(frame.svg).toMatch(/stroke-width="[\d.]+"/u);
      expect(frame.svg).not.toContain('stroke-width="calc(');
      await expect(frame.svg + '\n').toMatchFileSnapshot(
        `../../animation/browser-tests/fixtures/node-storyboard/process-four-step-${String(index + 1)}.svg`,
      );
    }
    expect((await call('render_storyboard', args)).structuredContent).toEqual(
      first.structuredContent,
    );
    expect(connection.stderr()).toBe('');
  });

  it.each(Object.keys(sceneCatalog))(
    'S1 S5 renders the validated %s example through the same SVG tool',
    async (type) => {
      const description = await call('describe_scene', { type });
      const spec = description.structuredContent?.example as { say: string[] };
      const result = await call('render_storyboard', { spec });
      expect(result.isError, type + ' ' + textOf(result).slice(0, 600)).toBeFalsy();
      expect(result.structuredContent).toMatchObject({
        format: 'svg',
        frames: spec.say.map((say, step) => ({ scene: 0, step, say })),
      });
      const frames = result.structuredContent?.frames as { svg: string }[];
      for (const { svg } of frames) {
        expect(svg, type).toMatch(/^<svg[\s>]/u);
        expect(svg, type).toContain('viewBox="0 0 640 360"');
        expect(svg, type).not.toMatch(/var\(--|light-dark\(|<script/u);
      }
    },
  );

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

  it('S6 preserves literal token syntax, reference syntax and XML metacharacters in narration', async () => {
    const say = [
      'Use var(--_scene-ink) here.',
      'Use var(--_scene-unknown) & "quotes".',
      'url(#kimen-scene-42-marker)',
      ...processSpec.say.slice(3),
    ];
    const result = await call('render_storyboard', {
      spec: { ...processSpec, say },
      format: 'svg',
    });
    expect(result.isError).toBeFalsy();
    const frames = result.structuredContent?.frames as { say: string; svg: string }[];
    expect(frames.map((frame) => frame.say)).toEqual(say);
    expect(frames[0]?.svg).toContain('aria-label="Use var(--_scene-ink) here."');
    expect(frames[1]?.svg).toContain(
      'aria-label="Use var(--_scene-unknown) &amp; &quot;quotes&quot;."',
    );
    expect(frames[2]?.svg).toContain('aria-label="url(#kimen-scene-42-marker)"');
  });

  it('S6 reports estimated font metrics while returning a complete storyboard', async () => {
    const spec = {
      ...processSpec,
      data: { items: [{ label: '🚀' }, ...processSpec.data.items.slice(1)] },
    };
    const result = await call('render_storyboard', { spec, format: 'svg' });
    expect(result.structuredContent).toMatchObject({
      ok: true,
      diagnostics: ['Estimated missing glyph metrics for "Instrument Sans".'],
    });
    expect(result.structuredContent?.frames).toHaveLength(5);
  });

  it('S7 returns validation errors without frames even for PNG', async () => {
    const spec = { ...processSpec, data: { items: [] } };
    for (const format of ['svg', 'png']) {
      const result = await call('render_storyboard', { spec, format });
      expect(result.structuredContent).toEqual(validateSceneSpec(spec));
    }
  });

  it('S4 S7 bound object and serialized specs before type lookup', async () => {
    const oversized = { ...processSpec, type: 'é'.repeat(35_000) };
    const unknown = { ...processSpec, type: 'x'.repeat(50_000) };
    for (const [spec, diagnostic] of [
      [oversized, /larger than 65536 UTF-8 bytes/u],
      [unknown, /unknown type/u],
    ] as const) {
      for (const name of ['validate_scene', 'render_storyboard']) {
        const args = name === 'render_storyboard' ? { format: 'svg' } : {};
        const json = await call(name, { ...args, spec: JSON.stringify(spec) });
        const object = await call(name, { ...args, spec });
        expect(object.structuredContent).toEqual(json.structuredContent);
        expect(object.structuredContent?.ok).toBe(false);
        expect(object.structuredContent?.errors).toHaveLength(1);
        expect(JSON.stringify(object.structuredContent?.errors)).toMatch(diagnostic);
        expect(object.structuredContent).not.toHaveProperty('frames');
        expect(textOf(object)).not.toContain('x'.repeat(100));
        expect(textOf(object)).not.toContain('é'.repeat(100));
        expect(textOf(object).length).toBeLessThan(
          512 + Object.keys(sceneCatalog).join(', ').length,
        );
      }
    }
  });

  it('S8 explains how a valid PNG request is handled', async () => {
    const result = await call('render_storyboard', { spec: processSpec, format: 'png' });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toMatch(/restricted.*permission/iu);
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

it('S2 documents example capacities and returns non-blocking fit warnings from stdio', async () => {
  const connection = await connect({ nodeFlags: CONTAINED_FLAGS });
  try {
    const description = await connection.client.callTool({
      name: 'describe_scene',
      arguments: { type: 'part-whole' },
    });
    const capacities = description.structuredContent?.textFit as
      | Record<string, SceneTextCapacity>
      | undefined;
    for (const path of [
      'data.parts[].label',
      'data.parts[].share',
      'data.total',
      'data.check',
      'data.note',
    ])
      expect(capacities?.[path]?.approximateGraphemes, path).toBeGreaterThan(0);
    expect(capacities?.['data.parts[].label']?.lines).toBe(1);
    const spec = description.structuredContent?.example as {
      data: { parts: { label: string }[] };
    };
    const part = spec.data.parts[3];
    if (!part) throw new Error('Part and whole authoring example is missing its fourth share');
    part.label = 'Images and downloaded asset processing';
    const validation = await connection.client.callTool({
      name: 'validate_scene',
      arguments: { spec },
    });
    expect(validation.structuredContent).toMatchObject(validateSceneSpec(spec));
    expect(validation.structuredContent?.ok).toBe(true);
    const warnings = validation.structuredContent?.warnings as SceneTextFitWarning[];
    expect(warnings.map(({ path }) => path)).toEqual(['data.parts[3].label']);
  } finally {
    await connection.close();
  }
});

it.each([
  ['Images', '8.8%', '41.2%', 'Imag…', 'es'],
  ['ToToTo', '10%', '40%', 'ToTo…', 'To'],
])(
  'S1 S4 labels the Node fit for %s as an estimate',
  async (label, share, firstShare, rendered, cut) => {
    const connection = await connect({ nodeFlags: CONTAINED_FLAGS });
    try {
      const result = await connection.client.callTool({
        name: 'validate_scene',
        arguments: {
          spec: {
            type: 'part-whole',
            data: {
              parts: [
                { label: 'Network', share: firstShare },
                { label: 'Scripts', share: '35%' },
                { label: 'Render', share: '15%' },
                { label, share },
              ],
              total: 'Total load: 2.0 s',
              check: 'The four parts add up to 100%',
            },
            say: ['Whole', 'Split', 'Scripts', 'Total'],
          },
        },
      });
      expect(result.structuredContent).toMatchObject({
        ok: true,
        warnings: [
          {
            estimated: true,
            code: 'text-fit',
            path: 'data.parts[3].label',
            part: 'n3',
            text: label,
            rendered,
            cut,
            capacity: { estimated: true, lines: 1 },
          },
        ],
      });
      const warnings = result.structuredContent?.warnings as { message: string }[];
      expect(warnings[0]?.message).toContain('may be cut');
    } finally {
      await connection.close();
    }
  },
);
