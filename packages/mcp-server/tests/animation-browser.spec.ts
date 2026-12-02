// @spec:276-animation-video-export
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { capture, isolatedPage, launchLocalBrowser } from '../src/animation/browser.js';
import { readMp4, readWebm } from './animation-containers.js';
import { matchesFrameState, pixelDistance } from './frame-pixels.js';
import { connect, type Connection, textOf } from './harness.js';

const spec = {
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Release' }] },
  say: ['Code is ready.', 'It ships.', 'The process is complete.'],
};

const custom = `defineScene({
  id: 'acme/checkout', duration: 2,
  steps: [[0, 'Choose an item.'], [1, 'Confirm the order.']],
  build(stage) {
    stage.box({ id: 'box', x: 80, y: 120, width: 160, height: 72, label: 'Choose' });
    stage.box({ id: 'next', x: 340, y: 120, width: 160, height: 72, label: 'Confirm', hidden: true });
    stage.appear(1, 'next');
    stage.highlight(1, 'next');
  },
});`;

const required = process.env['KIMEN_REQUIRE_ANIMATION_BROWSER'] === '1';
const skip = process.env['KIMEN_SKIP_ANIMATION_BROWSER'];
const enabled = required || skip === '0';
if (skip === '1' && required)
  throw new Error('Required Animation browser integration cannot be skipped.');
if (!enabled)
  process.stderr.write(
    'Animation browser integration skipped. Set KIMEN_REQUIRE_ANIMATION_BROWSER=1 or KIMEN_SKIP_ANIMATION_BROWSER=0 to opt in.\n',
  );

describe.skipIf(!enabled)('Animation export through local Chromium', () => {
  let directory: string;
  let connection: Connection | undefined;
  let unavailable: string | undefined;
  let availableH264 = false;
  let local: Browser | undefined;
  let probe: Page;

  // The passing 23-case train run spent about 0.9 s outside the test bodies.
  // Cold CI gets 8 s for the pinned Chromium launch, up to 30 s for the offline
  // probe navigation and 7 s for codec detection and the MCP handshake.
  beforeAll(async () => {
    try {
      local = await launchLocalBrowser();
    } catch (error) {
      if (required) throw error;
      unavailable = String(error);
      process.stderr.write(`Animation browser integration skipped. ${unavailable}\n`);
      return;
    }
    probe = await local.newPage({ offline: true });
    const origin = 'https://kimen-test.invalid/';
    await probe.route(origin, async (route) => {
      await route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' });
    });
    await probe.goto(origin, { timeout: 30_000 });
    availableH264 = await probe.evaluate(async () => {
      if (typeof VideoEncoder === 'undefined') return false;
      const config: VideoEncoderConfig = {
        codec: 'avc1.42002a',
        width: 160,
        height: 90,
        bitrate: 250_000,
        framerate: 24,
        latencyMode: 'quality',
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
  }, 45_000);

  beforeEach((context) => {
    if (unavailable) context.skip(unavailable);
  });

  afterAll(async () => {
    await connection?.close();
    await local?.close();
    if (directory) await rm(directory, { recursive: true, force: true });
  });

  async function webStills(
    width: number,
    height: number,
    theme: 'onmars' | 'material3',
    scheme: 'light' | 'dark',
    times: readonly number[],
  ) {
    if (!local) throw new Error('The reference browser is unavailable.');
    const { page } = await isolatedPage(
      local,
      { width, height, theme, scheme },
      new URL('../dist/animation/', import.meta.url),
    );
    try {
      await page.evaluate(async (input) => {
        const bundle = (
          globalThis as typeof globalThis & {
            kimenRenderer: {
              setup(
                inputs: { tag: string; locale: string; spec: typeof input }[],
              ): Promise<unknown>;
            };
          }
        ).kimenRenderer;
        await bundle.setup([{ tag: 'ki-scene-process', locale: 'en', spec: input }]);
      }, spec);
      const images: string[] = [];
      for (const time of times) {
        await page.evaluate(async (seconds) => {
          const scene = document.querySelector<
            HTMLElement & { seek(value: number): Promise<void> }
          >('ki-scene-process');
          if (!scene) throw new Error('The reference Process element did not mount.');
          scene.style.visibility = 'visible';
          await scene.seek(seconds);
        }, time);
        images.push((await capture(page)).toString('base64'));
      }
      return images;
    } finally {
      await page.context().close();
    }
  }

  it('S1 S2: writes WebM, captions and supported MP4', async () => {
    if (!connection) throw new Error('The MCP connection is unavailable.');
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
    expect(video).not.toHaveProperty('bytes');
    expect(video).toMatchObject({ frameCount: 144, frame: { fps: 24, aspect: '16:9' } });
    expect(await readFile(video.files.srt, 'utf8')).toBe(video.srt);
    expect(video.srt).toBe(
      '1\n00:00:00,000 --> 00:00:02,200\nCode is ready.\n\n' +
        '2\n00:00:02,200 --> 00:00:04,200\nIt ships.\n\n' +
        '3\n00:00:04,200 --> 00:00:06,000\nThe process is complete.\n',
    );
    expect(Boolean(video.files.mp4)).toBe(availableH264);
    const mp4 = video.files.mp4 ? await readFile(video.files.mp4) : undefined;
    if (mp4) expect(mp4.subarray(4, 8).toString()).toBe('ftyp');
    // Check the three storyboard step ends, the mid-handoff frame and the 3.75 s
    // sample that failed in CI. The transfer holds its end picture from 3.75 s
    // through the closing beat, whose distinct narration is asserted in SRT.
    const times = [2.199, 2.875, 3.75, 4.199, 6];
    const stills = await webStills(160, 90, 'onmars', 'light', times);
    expect(new Set(stills.slice(0, 3)).size).toBe(3);
    expect(stills.slice(3)).toEqual([stills[2], stills[2]]);
    const timeline = Array.from({ length: 144 }, (_, index) =>
      Math.round((index * 1_000_000) / 24),
    );
    const targets = times.map((time) => {
      const index = Math.min(Math.floor(time * 24), timeline.length - 1);
      return timeline[index] ?? -1;
    });
    for (const [mime, bytes, read] of [
      ['video/webm', webm, readWebm],
      ['video/mp4', mp4, readMp4],
    ] as const) {
      if (!bytes) continue;
      const track = read(bytes);
      expect(
        track.samples.map(({ timestamp }) => timestamp),
        `${mime} sample times in µs`,
      ).toEqual(timeline);
      const samples = track.samples.map(({ bytes: packet, key, timestamp }) => ({
        data: Buffer.from(packet).toString('base64'),
        timestamp,
        key,
      }));
      const playback = await probe.evaluate(
        async ({ type, data, codec, description, samples, targets, references }) => {
          function binary(base64: string) {
            return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
          }
          const video = document.createElement('video');
          const source = URL.createObjectURL(new Blob([binary(data)], { type }));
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
                reject(new Error('The browser could not open the export.'));
              },
              { once: true },
            );
          });
          video.preload = 'metadata';
          document.body.append(video);
          video.src = source;
          try {
            await metadata;
            const canvas = new OffscreenCanvas(video.videoWidth, video.videoHeight);
            const drawing = canvas.getContext('2d');
            function pixels(image: CanvasImageSource) {
              if (!drawing) throw new Error('The decoder canvas is unavailable.');
              drawing.drawImage(image, 0, 0);
              return Array.from(drawing.getImageData(0, 0, canvas.width, canvas.height).data);
            }
            const expected = await Promise.all(
              references.map(async (png) => {
                const image = await createImageBitmap(
                  new Blob([binary(png)], { type: 'image/png' }),
                );
                try {
                  return pixels(image);
                } finally {
                  image.close();
                }
              }),
            );
            // Decode from the first sync sample. The decoded timestamp identifies
            // the frame even when decode completion and compositor timing differ.
            const actual = new Map<number, number[]>();
            let decodeError: DOMException | undefined;
            const decoder = new VideoDecoder({
              output(frame) {
                try {
                  if (targets.includes(frame.timestamp)) actual.set(frame.timestamp, pixels(frame));
                } finally {
                  frame.close();
                }
              },
              error(error) {
                decodeError = error;
              },
            });
            try {
              decoder.configure({
                codec,
                ...(description ? { description: binary(description) } : {}),
              });
              for (const { timestamp, data, key } of samples) {
                decoder.decode(
                  new EncodedVideoChunk({
                    type: key ? 'key' : 'delta',
                    timestamp,
                    data: binary(data),
                  }),
                );
              }
              await decoder.flush();
              if (decodeError) throw decodeError;
            } finally {
              if (decoder.state !== 'closed') decoder.close();
            }
            return {
              duration: video.duration,
              width: video.videoWidth,
              height: video.videoHeight,
              expected,
              actual: targets.map((timestamp) => actual.get(timestamp) ?? null),
            };
          } finally {
            video.removeAttribute('src');
            video.load();
            video.remove();
            URL.revokeObjectURL(source);
          }
        },
        {
          type: mime,
          data: bytes.toString('base64'),
          codec: track.codec,
          description: track.description?.toString('base64'),
          samples,
          targets,
          references: stills,
        },
      );
      expect(playback).toMatchObject({ width: 160, height: 90 });
      expect(playback.duration).toBeCloseTo(6, 3);
      for (const [index, actual] of playback.actual.entries()) {
        const expected = playback.expected[index];
        const label = `${mime} sample ${String(targets[index])} µs for still ${String(times[index])} s`;
        if (!actual || !expected) throw new Error(`${label} did not decode`);
        expect(pixelDistance(actual, expected), label).toBeLessThan(12);
        for (const [otherIndex, other] of playback.expected.slice(0, 3).entries()) {
          if (otherIndex === Math.min(index, 2)) continue;
          expect(
            matchesFrameState(actual, expected, other),
            `${label} vs ${String(times[otherIndex])} s (full-frame reference gap ${String(pixelDistance(expected, other))})`,
          ).toBe(true);
        }
      }
    }
  }, 120_000);

  it('S3: writes one cue per step across the outgoing hold, fade and final hold', async () => {
    if (!connection) throw new Error('The MCP connection is unavailable.');
    const incoming = {
      ...spec,
      transition: 'fade',
      say: ['Plan again.', 'Build again.', 'Finish again.'],
    };
    const result = await connection.client.callTool(
      {
        name: 'render_video',
        arguments: {
          spec: { title: 'Two pieces', frame: { fps: 24 }, scenes: [spec, incoming] },
          size: { width: 64, height: 36 },
          outputDir: directory,
        },
      },
      { timeout: 120_000 },
    );
    expect(result.isError, textOf(result)).not.toBe(true);
    const output = result.structuredContent as {
      frameCount: number;
      files: { srt: string };
      srt: string;
    };
    expect(output.frameCount).toBe(366);
    expect(output.srt).toBe(
      '1\n00:00:00,000 --> 00:00:02,200\nCode is ready.\n\n' +
        '2\n00:00:02,200 --> 00:00:04,200\nIt ships.\n\n' +
        '3\n00:00:04,200 --> 00:00:07,850\nThe process is complete.\n\n' +
        '4\n00:00:07,850 --> 00:00:10,050\nPlan again.\n\n' +
        '5\n00:00:10,050 --> 00:00:12,050\nBuild again.\n\n' +
        '6\n00:00:12,050 --> 00:00:15,250\nFinish again.\n',
    );
    expect(await readFile(output.files.srt, 'utf8')).toBe(output.srt);
  }, 130_000);

  it('S4: captures the exact authored steps in Material 3 dark', async () => {
    if (!connection) throw new Error('The MCP connection is unavailable.');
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
    const output = result.structuredContent as {
      frames: { path: string; say: string; time: number; scene: number; step: number }[];
    };
    expect(output.frames.map(({ say }) => say)).toEqual(spec.say);
    const images = await Promise.all(output.frames.map(({ path }) => readFile(path)));
    for (const image of images) {
      expect(image.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
      expect(image.readUInt32BE(16)).toBe(320);
      expect(image.readUInt32BE(20)).toBe(180);
    }
    const stepEnds = [2.199, 4.199, 6];
    expect(output.frames.map(({ time }) => time)).toEqual(stepEnds);
    expect(output.frames.map(({ scene, step }) => [scene, step])).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
    ]);
    expect(new Set(output.frames.map(({ path }) => path)).size).toBe(3);
    const themed = await webStills(320, 180, 'material3', 'dark', stepEnds);
    expect(images.map((image) => image.toString('base64'))).toEqual(themed);
    // The Process card and spec 264 hold the last highlight during the closing narration.
    // S4 exports one file per step, including the closing beat with its own narration.
    expect(themed[0]).not.toBe(themed[1]);
    expect(themed[1]).toBe(themed[2]);
    const [light] = await webStills(320, 180, 'onmars', 'light', [stepEnds[0] ?? 0]);
    expect(light).not.toBe(themed[0]);
  });

  async function validate(source: string) {
    if (!connection) throw new Error(unavailable ?? 'The browser is unavailable.');
    const result = await connection.client.callTool({
      name: 'validate_custom_scene',
      arguments: { source },
    });
    return result.structuredContent as { ok: boolean; errors: string[] };
  }

  it('S7: accepts a namespaced custom scene with complete step ends', async () => {
    expect(await validate(custom)).toEqual({ ok: true, errors: [] });
  });

  it('S8: reports two accents and text beyond the stage', async () => {
    const result = await validate(
      custom
        .replace('x: 340', 'x: 720')
        .replace("stage.highlight(1, 'next');", "stage.highlight(1, ['box', 'next']);"),
    );
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/accent/iu);
    expect(result.errors.join('\n')).toMatch(/text.*stage/iu);
  });

  it.each(["stroke: '#c00'", 'radius: 12', "font: 'Arial'"])(
    'S8: rejects each literal styling override (%s)',
    async (literal) => {
      const result = await validate(
        custom.replace("label: 'Choose'", `label: 'Choose', ${literal}`),
      );
      expect(result.ok).toBe(false);
      expect(result.errors.join('\n')).toMatch(/token/iu);
    },
  );

  it('S7: keeps authoring code outside the trusted DOM realm', async () => {
    const result =
      await validate(`if (typeof document !== 'undefined') throw new Error('DOM exposed');
${custom}`);
    expect(result).toEqual({ ok: true, errors: [] });
  });

  it.each([
    ["id: 'acme/checkout'", "id: 'checkout'", /namespaced/iu],
    ["[1, 'Confirm the order.']", "[2, 'Confirm the order.']", /duration/iu],
    ["[1, 'Confirm the order.']", "[0, 'Confirm the order.']", /increase/iu],
    ["[1, 'Confirm the order.']", '[1]', /say/iu],
    ["[1, 'Confirm the order.']", "[1, '   ']", /say/iu],
    ["stage.appear(1, 'next');", "stage.appear(1, 'missing');", /missing|unknown|render/iu],
  ])(
    'S7 S8: rejects invalid registration or drawing commands (%s)',
    async (before, after, issue) => {
      const result = await validate(custom.replace(before, after));
      expect(result.ok).toBe(false);
      expect(result.errors.join('\n')).toMatch(issue);
    },
  );

  it.each([
    "rect({ id: 'box', x: 700, y: 120, width: 120, height: 60 })",
    "shape({ id: 'corners', x: 0, y: 0, d: 'M-80 -80h20v20h-20z M700 420h20v20h-20z' })",
  ])('S8: rejects a held frame containing only fully clipped paint (%s)', async (buildCall) => {
    const result = await validate(`defineScene({
      id: 'acme/clipped', dur: 2, steps: [[0, 'Only the background is visible.']],
      build(stage) { stage.${buildCall}; },
    });`);
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/step 1.*no visible information/iu);
  });

  it('S7 S8: counts the visible segment of a compound path at the stage edge', async () => {
    const result = await validate(`defineScene({
      id: 'acme/crossing', dur: 2, steps: [[0, 'The mark enters the stage.']],
      build(stage) {
        stage.shape({
          id: 'corners', x: 0, y: 0,
          d: 'M-80 -80h20v20h-20z M-8 150h16v16h-16z M700 420h20v20h-20z',
        });
      },
    });`);
    expect(result).toEqual({ ok: true, errors: [] });
  });

  it('S9: reports a blocked request and sends no traffic to the endpoint', async () => {
    let requests = 0;
    const endpoint = createServer((_request, response) => {
      requests += 1;
      response.end('Hello');
    });
    try {
      await new Promise<void>((resolve, reject) => {
        endpoint.once('error', reject);
        endpoint.listen(0, '127.0.0.1', resolve);
      });
      const address = endpoint.address();
      if (!address || typeof address === 'string') throw new Error('Missing endpoint address.');
      const url = `http://127.0.0.1:${String(address.port)}/sample`;
      const result = await validate(`try { await fetch('${url}'); } catch {}\n${custom}`);
      expect(result.ok).toBe(false);
      expect(result.errors.join('\n')).toMatch(/network|external/iu);
      expect(requests).toBe(0);
    } finally {
      await new Promise<void>((resolve) =>
        endpoint.close(() => {
          resolve();
        }),
      );
    }
  });

  it('S10: stops a nonterminating custom build', async () => {
    const result = await validate(custom.replace('build(stage) {', 'build(stage) { for (;;) {}'));
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/time limit/iu);
    expect(await validate(custom)).toEqual({ ok: true, errors: [] });
  });

  it('S10: stops a scene beyond the memory budget and releases the browser slot', async () => {
    const result = await validate(`const buffers = Array.from({ length: 12 }, () =>
      new Uint8Array(12 * 1024 * 1024).fill(1));
      await new Promise((resolve) => setTimeout(resolve, 3000));
      if (buffers.length) { ${custom} }
    `);
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/memory budget/iu);
    expect(await validate(custom)).toEqual({ ok: true, errors: [] });
  });

  it('S11: parses named SVG stills with the special characters intact', async () => {
    const result = await connection?.client.callTool({
      name: 'render_storyboard',
      arguments: {
        spec: {
          ...spec,
          say: ['Code & <ship> 🚀', ...spec.say.slice(1)],
          data: { items: [{ label: 'Co\u0000de & <ship> 🚀' }, { label: 'Release' }] },
        },
      },
    });
    expect(result?.isError).not.toBe(true);
    const frames = (result?.structuredContent as { frames: { svg: string; say: string }[] }).frames;
    const parsed = await probe.evaluate(
      (items) =>
        items.map(({ svg }) => {
          const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
          const root = doc.documentElement;
          return {
            parsed: !doc.querySelector('parsererror'),
            svg: root.namespaceURI === 'http://www.w3.org/2000/svg',
            role: root.getAttribute('role'),
            name: root.getAttribute('aria-label'),
            label: doc.querySelector('title')?.textContent,
          };
        }),
      frames,
    );
    expect(parsed).toHaveLength(3);
    for (const [index, root] of parsed.entries()) {
      expect(root).toMatchObject({
        parsed: true,
        svg: true,
        role: 'img',
        name: frames[index]?.say,
      });
    }
    expect(parsed[0]?.label).toBe('Code & <ship> 🚀');
  });

  it('S4: a cancelled MCP call removes PNGs before another browser job starts', async () => {
    if (!connection) throw new Error('The MCP connection is unavailable.');
    const outputDir = await mkdtemp(join(directory, 'cancel-'));
    const controller = new AbortController();
    const pending = connection.client.callTool(
      {
        name: 'render_storyboard',
        arguments: {
          spec: { title: 'Review', scenes: Array.from({ length: 8 }, () => spec) },
          format: 'png',
          outputDir,
        },
      },
      { signal: controller.signal },
    );
    const failure = expect(pending).rejects.toThrow();
    try {
      await vi.waitFor(
        async () => {
          const [job] = await readdir(outputDir);
          expect(job).toBeDefined();
          if (job) expect(await readdir(join(outputDir, job))).toContain('scene-1-step-1.png');
        },
        { timeout: 15_000, interval: 20 },
      );
    } finally {
      controller.abort();
      await failure;
    }
    await vi.waitFor(
      async () => {
        expect(await readdir(outputDir)).toEqual([]);
      },
      { timeout: 5000 },
    );
    expect(await validate(custom)).toEqual({ ok: true, errors: [] });
  });
});
