// @spec:276-animation-video-export
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchLocalBrowser } from '../src/animation/browser.js';
import { connect, type Connection, textOf } from './harness.js';

const spec = {
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Release' }] },
  say: ['Code is ready.', 'It ships.', 'The process is complete.'],
};

const custom = `defineScene({
  id: 'acme/checkout', dur: 2,
  steps: [[0, 'Choose an item.'], [1, 'Confirm the order.']],
  build(stage) {
    stage.box({ id: 'box', x: 80, y: 120, width: 160, height: 72, label: 'Choose' });
    stage.box({ id: 'next', x: 340, y: 120, width: 160, height: 72, label: 'Confirm', hidden: true });
    stage.appear(1, 'next');
    stage.highlight(1, 'next');
  },
});`;

const disabled = process.env['KIMEN_SKIP_ANIMATION_BROWSER'] === '1';
if (disabled)
  process.stderr.write(
    'Animation browser integration skipped because KIMEN_SKIP_ANIMATION_BROWSER=1.\n',
  );

describe.skipIf(disabled)('Animation export through local Chromium', () => {
  let directory: string;
  let connection: Connection | undefined;
  let unavailable: string | undefined;
  let availableH264 = false;
  let local: Browser | undefined;
  let probe: Page;

  beforeAll(async () => {
    try {
      local = await launchLocalBrowser();
    } catch (error) {
      unavailable = String(error);
      process.stderr.write(`Animation browser integration skipped. ${unavailable}\n`);
      return;
    }
    probe = await local.newPage({ offline: true });
    const origin = 'https://kimen-test.invalid/';
    await probe.route(origin, async (route) => {
      await route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' });
    });
    await probe.goto(origin);
    availableH264 = await probe.evaluate(async () => {
      if (typeof VideoEncoder === 'undefined') return false;
      const config: VideoEncoderConfig = {
        codec: 'avc1.42002a',
        width: 160,
        height: 90,
        bitrate: 250_000,
        framerate: 24,
        latencyMode: 'realtime',
        avc: { format: 'avc' },
      };
      if (!(await VideoEncoder.isConfigSupported(config)).supported) return false;
      let encoded = false;
      const encoder = new VideoEncoder({
        output(_chunk, metadata) {
          encoded = !!metadata?.decoderConfig?.description;
        },
        error() {
          encoded = false;
        },
      });
      const canvas = new OffscreenCanvas(160, 90);
      canvas.getContext('2d')?.fillRect(0, 0, 160, 90);
      const frame = new VideoFrame(canvas, { timestamp: 0, duration: 41667 });
      try {
        encoder.configure(config);
        encoder.encode(frame, { keyFrame: true });
        await encoder.flush();
        return encoded;
      } catch {
        return false;
      } finally {
        if (encoder.state !== 'closed') encoder.close();
        frame.close();
      }
    });
    directory = await mkdtemp(join(tmpdir(), 'kimen-animation-browser-test-'));
    const env: Record<string, string> = {};
    for (const name of ['KIMEN_CHROMIUM_PATH', 'PLAYWRIGHT_BROWSERS_PATH']) {
      const value = process.env[name];
      if (value) env[name] = value;
    }
    connection = await connect({ env });
  });

  afterAll(async () => {
    await connection?.close();
    await local?.close();
    if (directory) await rm(directory, { recursive: true, force: true });
  });

  it('S1 S2: writes WebM, captions and supported MP4', async (context) => {
    if (!connection) {
      context.skip(unavailable ?? 'The browser is unavailable.');
      return;
    }
    const result = await connection.client.callTool({
      name: 'render_video',
      arguments: {
        spec,
        frame: { fps: 24 },
        size: { width: 160, height: 90 },
        outputDir: directory,
      },
    });
    expect(result.isError, textOf(result)).not.toBe(true);
    const video = result.structuredContent as {
      files: { webm: string; srt: string; mp4?: string };
      srt: string;
    };
    const webm = await readFile(video.files.webm);
    expect(webm.subarray(0, 4).toString('hex')).toBe('1a45dfa3');
    expect(await readFile(video.files.srt, 'utf8')).toBe(video.srt);
    for (const say of spec.say) expect(video.srt).toContain(say);
    expect(Boolean(video.files.mp4)).toBe(availableH264);
    const mp4 = video.files.mp4 ? await readFile(video.files.mp4) : undefined;
    if (mp4) expect(mp4.subarray(4, 8).toString()).toBe('ftyp');
    for (const [mime, bytes] of [
      ['video/webm', webm],
      ['video/mp4', mp4],
    ] as const) {
      if (!bytes) continue;
      const playback = await probe.evaluate(
        async ([type, data]) => {
          const video = document.createElement('video');
          const binary = Uint8Array.from(atob(data), (character) => character.charCodeAt(0));
          const source = URL.createObjectURL(new Blob([binary], { type }));
          const metadata = new Promise<void>((resolve, reject) => {
            video.addEventListener(
              'loadedmetadata',
              () => {
                resolve();
              },
              { once: true },
            );
            video.addEventListener(
              'error',
              () => {
                reject(new Error('The browser could not decode the export.'));
              },
              { once: true },
            );
          });
          document.body.append(video);
          video.src = source;
          try {
            await metadata;
            const ready = new Promise<void>((resolve) => {
              video.addEventListener(
                'seeked',
                () => {
                  resolve();
                },
                { once: true },
              );
            });
            video.currentTime = 4;
            await ready;
            return {
              duration: video.duration,
              width: video.videoWidth,
              height: video.videoHeight,
              seeking: video.seeking,
            };
          } finally {
            video.remove();
            URL.revokeObjectURL(source);
          }
        },
        [mime, bytes.toString('base64')] as const,
      );
      expect(playback).toMatchObject({ width: 160, height: 90, seeking: false });
      expect(playback.duration).toBeCloseTo(6, 3);
    }
  }, 120_000);

  it('S4: returns distinct step-end PNGs with the original captions', async (context) => {
    if (!connection) {
      context.skip(unavailable ?? 'The browser is unavailable.');
      return;
    }
    const result = await connection.client.callTool({
      name: 'render_storyboard',
      arguments: {
        spec,
        format: 'png',
        theme: 'material3',
        scheme: 'dark',
        size: { width: 320, height: 180 },
        outputDir: directory,
      },
    });
    expect(result.isError, textOf(result)).not.toBe(true);
    const output = result.structuredContent as { frames: { path: string; say: string }[] };
    expect(output.frames.map(({ say }) => say)).toEqual(spec.say);
    const images = await Promise.all(output.frames.map(({ path }) => readFile(path)));
    for (const image of images) {
      expect(image.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
      expect(image.readUInt32BE(16)).toBe(320);
      expect(image.readUInt32BE(20)).toBe(180);
    }
    expect(images[0]).not.toEqual(images[1]);
  });

  async function validate(source: string) {
    if (!connection) throw new Error(unavailable ?? 'The browser is unavailable.');
    const result = await connection.client.callTool({
      name: 'validate_custom_scene',
      arguments: { source },
    });
    return result.structuredContent as { ok: boolean; errors: string[] };
  }

  it('S7: accepts a namespaced custom scene with complete step ends', async (context) => {
    if (unavailable) context.skip(unavailable);
    expect(await validate(custom)).toEqual({ ok: true, errors: [] });
  });

  it('S8: reports two accents and text beyond the stage', async (context) => {
    if (unavailable) context.skip(unavailable);
    const result = await validate(
      custom
        .replace('x: 340', 'x: 720')
        .replace("stage.highlight(1, 'next');", "stage.highlight(1, ['box', 'next']);"),
    );
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/accent/iu);
    expect(result.errors.join('\n')).toMatch(/text.*stage/iu);
  });

  it('S8: rejects a literal stroke, radius and font', async (context) => {
    if (unavailable) context.skip(unavailable);
    const result = await validate(
      custom.replace(
        "label: 'Choose'",
        "label: 'Choose', radius: 12, stroke: '#c00', font: 'Arial'",
      ),
    );
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/token/iu);
  });

  it('S9: blocks network access inside the custom scene', async (context) => {
    if (unavailable) context.skip(unavailable);
    const result = await validate(`await fetch('https://external.invalid/');\n${custom}`);
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/network|external/iu);
  });

  it('S10: stops a nonterminating custom build', async (context) => {
    if (unavailable) context.skip(unavailable);
    const result = await validate(custom.replace('build(stage) {', 'build(stage) { for (;;) {}'));
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/time limit/iu);
  });
});
