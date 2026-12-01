import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import type { Browser } from 'playwright-core';

import { stepEnd } from '../../../animation/src/player/player-clock.js';
import { capture, isolatedPage, launchLocalBrowser } from './browser.js';
import type { VideoSample } from './bytes.js';
import { type ExportOptions, maxSeconds, prepareExport, type PreparedExport } from './input.js';
import { muxMp4 } from './mp4.js';
import type { customValidator } from './page/custom.js';
import type { renderer } from './page/render.js';
import type { EncodedBatch } from './page/video-encoder.js';
import { renderSvgStoryboard } from './svg-storyboard.js';
import {
  composeTimeline,
  frameCount,
  frameTime,
  frameTimestamp,
  subtitles,
  type Timeline,
} from './timeline.js';
import { muxWebm } from './webm.js';

declare global {
  var kimenRenderer: typeof renderer;
  var kimenCustomValidator: typeof customValidator;
}

export type AnimationRequest =
  | { readonly kind: 'video'; readonly options: ExportOptions }
  | { readonly kind: 'storyboard'; readonly format: 'png' | 'svg'; readonly options: ExportOptions }
  | { readonly kind: 'custom'; readonly source: string };

let browserBusy = false;
const videoDeadline = 300_000;
const customDeadline = 5000;
const maxOutputBytes = 96 * 1024 * 1024;

async function browserJob<T>(execute: (browser: Browser) => Promise<T>): Promise<T> {
  if (browserBusy)
    throw new Error('An Animation browser job is already running. Retry after it completes.');
  browserBusy = true;
  let browser: Browser | undefined;
  try {
    browser = await launchLocalBrowser();
    return await execute(browser);
  } finally {
    try {
      await browser?.close();
    } finally {
      browserBusy = false;
    }
  }
}

class DeadlineError extends Error {}

async function within<T>(job: Promise<T>, ms: number, message: string): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      job,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
          reject(new DeadlineError(message));
        }, ms);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

async function writeJob<Result>(
  requested: string | undefined,
  write: (directory: string) => Promise<Result>,
): Promise<Result> {
  const parent = requested ? resolve(requested) : tmpdir();
  await mkdir(parent, { recursive: true });
  const dir = await mkdtemp(join(parent, 'kimen-animation-'));
  try {
    return await write(dir);
  } catch (error) {
    await rm(dir, { recursive: true, force: true });
    throw error;
  }
}

async function validateCustom(browser: Browser, source: string) {
  if (Buffer.byteLength(source) > 65_536)
    throw new Error('Custom scene source must be at most 64 KiB.');
  const { page, blocked, candidate } = await isolatedPage(browser, {
    width: 640,
    height: 360,
    theme: 'onmars',
    scheme: 'light',
    customSource: source,
  });
  const timeoutMessage = 'Custom scene validation exceeded its 5-second time limit.';
  try {
    const report = await within(
      page.evaluate(
        ([moduleSource, url]) => globalThis.kimenCustomValidator.validate(moduleSource, url),
        [source, candidate] as const,
      ),
      customDeadline,
      timeoutMessage,
    );
    const errors = [...new Set([...report.errors, ...blocked])].slice(0, 30);
    return { ok: report.ok && errors.length === 0, errors };
  } catch (error) {
    if (error instanceof DeadlineError) return { ok: false, errors: [timeoutMessage] };
    throw error;
  }
}

async function setup(browser: Browser, options: PreparedExport) {
  const { page } = await isolatedPage(browser, options);
  const sceneInputs = options.scenes.map(({ tag, locale, spec }) => ({ tag, locale, spec }));
  const timing = await within(
    page.evaluate((inputs) => globalThis.kimenRenderer.setup(inputs), sceneInputs),
    10_000,
    'Loading the packaged scenes or fonts exceeded the time limit.',
  );
  return { page, timing };
}

async function pngStoryboard(browser: Browser, options: PreparedExport, outputDir?: string) {
  const { page } = await setup(browser, options);
  return writeJob(outputDir, async (directory) => {
    const frames = [];
    let total = 0;
    for (const [scene, { spec, schedule }] of options.scenes.entries()) {
      for (const [step, say] of spec.say.entries()) {
        const time = stepEnd(schedule, step);
        await within(
          page.evaluate(([i, t]) => globalThis.kimenRenderer.still(i, t), [scene, time] as const),
          5000,
          'Rendering a storyboard step exceeded the time limit.',
        );
        const bytes = await capture(page);
        total += bytes.length;
        if (total > maxOutputBytes)
          throw new Error('PNG storyboard exceeds 96 MiB. Use a smaller frame size.');
        const path = join(directory, `scene-${String(scene + 1)}-step-${String(step + 1)}.png`);
        await writeFile(path, bytes, { flag: 'wx' });
        frames.push({ scene, step, time, say, path });
      }
    }
    return { format: 'png', frames };
  });
}

interface Track {
  readonly samples: VideoSample[];
  config?: Buffer;
  error?: string;
}

async function encode(
  page: Awaited<ReturnType<typeof setup>>['page'],
  options: PreparedExport,
  timeline: Timeline,
) {
  const { fps, width, height } = options;
  const count = frameCount(timeline.duration, fps);
  await page.evaluate((plan) => {
    globalThis.kimenRenderer.setTimeline(plan);
  }, timeline);
  const tracks = new Map<EncodedBatch['codec'], Track>();
  let mp4Unavailable: string | undefined;
  let bytes = 0;
  function collect(result: { batches: EncodedBatch[]; mp4Unavailable?: string }) {
    mp4Unavailable ??= result.mp4Unavailable;
    for (const batch of result.batches) {
      const track = tracks.get(batch.codec) ?? { samples: [] };
      tracks.set(batch.codec, track);
      if (batch.config && !track.config) track.config = Buffer.from(batch.config, 'base64');
      if (batch.error) track.error = batch.error;
      for (const packet of batch.packets) {
        if (packet.timestamp !== frameTimestamp(track.samples.length, fps)) {
          track.error = 'The encoder emitted an out-of-order or missing frame.';
          break;
        }
        const decoded = Buffer.from(packet.base64, 'base64');
        bytes += decoded.length;
        if (bytes > maxOutputBytes)
          throw new Error('Encoded video exceeds 96 MiB. Export a shorter or smaller piece.');
        track.samples.push({ bytes: decoded, key: packet.key });
      }
      if (track.error && batch.codec !== 'avc') throw new Error(track.error);
    }
  }
  for (let index = 0; index < count; index += 1) {
    await page.evaluate((time) => globalThis.kimenRenderer.render(time), frameTime(index, fps));
    const png = (await capture(page)).toString('base64');
    const timestamp = frameTimestamp(index, fps);
    const duration = frameTimestamp(index + 1, fps) - timestamp;
    if (index === 0) {
      collect(
        await page.evaluate(
          ([size, still, length]) => globalThis.kimenRenderer.beginEncoding(size, still, length),
          [{ width, height, fps }, png, duration] as const,
        ),
      );
    } else {
      collect(
        await page.evaluate(
          ([still, start, length, key]) =>
            globalThis.kimenRenderer.encodeStill(still, start, length, key),
          [png, timestamp, duration, index % (fps * 2) === 0] as const,
        ),
      );
    }
  }
  collect(await page.evaluate(() => globalThis.kimenRenderer.finishEncoding()));
  const codec: 'vp8' | 'vp9' = tracks.has('vp9') ? 'vp9' : 'vp8';
  const webm = tracks.get(codec);
  if (webm?.samples.length !== count)
    throw new Error(`The WebM encoder did not return all ${String(count)} frames.`);
  const mp4 = tracks.get('avc');
  if (mp4 && (mp4.error || mp4.samples.length !== count || !mp4.config))
    mp4Unavailable = mp4.error ?? 'The H.264 encoder did not produce a complete track.';
  return { count, codec, webm, mp4, mp4Unavailable } as const;
}

async function renderVideo(browser: Browser, options: PreparedExport, outputDir?: string) {
  const { page, timing } = await setup(browser, options);
  const timeline = composeTimeline(
    options.scenes.map(({ duration, cues, transition }) => ({ duration, cues, transition })),
    options.explainer ? timing.hold : 0,
    timing.fade,
  );
  if (timeline.duration > maxSeconds)
    throw new Error(
      `Export duration including holds and transitions cannot exceed ${String(maxSeconds)} seconds.`,
    );
  const { count, codec, webm, mp4, mp4Unavailable } = await within(
    encode(page, options, timeline),
    videoDeadline,
    'Video export exceeded the 5-minute time limit. Export a shorter or smaller piece.',
  );
  const srt = subtitles(timeline);
  return writeJob(outputDir, async (directory) => {
    const files: { webm: string; srt: string; mp4?: string } = {
      webm: join(directory, 'animation.webm'),
      srt: join(directory, 'animation.srt'),
    };
    await writeFile(files.webm, muxWebm(webm.samples, options, codec), { flag: 'wx' });
    await writeFile(files.srt, srt, { flag: 'wx' });
    if (mp4?.config && !mp4Unavailable) {
      files.mp4 = join(directory, 'animation.mp4');
      await writeFile(files.mp4, muxMp4(mp4.samples, options, mp4.config), { flag: 'wx' });
    }
    return {
      files,
      srt,
      frameCount: count,
      frame: { fps: options.fps, aspect: '16:9' },
      size: { width: options.width, height: options.height },
      ...(mp4Unavailable ? { mp4Unavailable } : {}),
    };
  });
}

export async function runAnimationJob(request: AnimationRequest): Promise<Record<string, unknown>> {
  if (request.kind === 'custom')
    return browserJob((browser) => validateCustom(browser, request.source));
  const options = prepareExport(request.options);
  const outputDir = request.options.outputDir;
  if (request.kind === 'video')
    return browserJob((browser) => renderVideo(browser, options, outputDir));
  // The agent-tools SVG renderer plugs into this branch of the shared format switch.
  if (request.format === 'svg')
    return { format: 'svg', frames: await renderSvgStoryboard(options) };
  return browserJob((browser) => pngStoryboard(browser, options, outputDir));
}
