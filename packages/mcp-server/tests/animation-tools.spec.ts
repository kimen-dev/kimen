// @spec:276-animation-video-export
import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { BUNDLE, connect, type Connection, textOf } from './harness.js';

const spec = {
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Release' }] },
  say: ['Code is ready.', 'It ships.', 'The process is complete.'],
};

describe('Animation tools on an installation without the optional peer', () => {
  let connection: Connection | undefined;
  let directory: string;

  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), 'kimen-mcp-no-peer-'));
    const dist = join(directory, 'dist');
    await cp(dirname(BUNDLE), dist, { recursive: true });
    connection = await connect({ binary: join(dist, 'kimen-mcp.mjs') });
  });

  afterAll(async () => {
    await connection?.close();
    if (directory) await rm(directory, { recursive: true, force: true });
  });

  it.each([
    { name: 'render_video', arguments: { spec } },
    { name: 'render_storyboard', arguments: { spec, format: 'png' } },
    { name: 'validate_custom_scene', arguments: { source: 'defineScene({})' } },
  ])('S5: $name gives installation instructions', async (request) => {
    if (!connection) throw new Error('The server did not start.');
    const result = await connection.client.callTool(request);
    expect(result.isError).toBe(true);
    expect(textOf(result)).toMatch(/install.*playwright-core@1\.65\.2/iu);
    expect(textOf(result)).toContain('KIMEN_CHROMIUM_PATH');
  });

  it('S6: oversized video explains the size limit before creating files', async () => {
    const outputDir = await mkdtemp(join(directory, 'oversized-'));
    if (!connection) throw new Error('The server did not start.');
    const result = await connection.client.callTool({
      name: 'render_video',
      arguments: { spec, size: { width: 2560, height: 1440 }, outputDir },
    });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toMatch(/1920.*1080/u);
    expect(await readdir(outputDir)).toEqual([]);
  });

  it('S11: the default storyboard contains one SVG and narration per step', async () => {
    if (!connection) throw new Error('The server did not start.');
    const result = await connection.client.callTool({
      name: 'render_storyboard',
      arguments: {
        spec: {
          ...spec,
          data: { items: [{ label: 'Co\u0000de & <ship> 🚀' }, { label: 'Release' }] },
        },
      },
    });
    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toMatchObject({
      format: 'svg',
      frames: spec.say.map((say) => ({ say })),
    });
    const data = result.structuredContent as { frames: { svg: string }[] };
    for (const [{ svg }, say] of data.frames.map(
      (frame, index) => [frame, spec.say[index]] as const,
    )) {
      expect(svg).toMatch(/^<svg[\s>]/u);
      expect(svg).toContain('role="img"');
      expect(svg).toContain(`aria-label="${say ?? ''}"`);
      expect(svg).not.toContain('\u0000');
    }
    expect(data.frames[0]?.svg).toContain('Code &amp; &lt;ship&gt; 🚀');
  });
});

it('S5: a missing configured browser names the path and the remedy', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'kimen-mcp-no-chromium-'));
  const browserPath = join(directory, 'missing-chromium');
  const connection = await connect({ env: { KIMEN_CHROMIUM_PATH: browserPath } });
  try {
    const result = await connection.client.callTool({
      name: 'render_storyboard',
      arguments: { spec, format: 'png' },
    });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain(browserPath);
    expect(textOf(result)).toMatch(/executable.*Chromium|Chromium.*executable/iu);
  } finally {
    await connection.close();
    await rm(directory, { recursive: true, force: true });
  }
});
