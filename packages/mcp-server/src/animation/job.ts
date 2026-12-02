import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Browser } from 'playwright-core';

import { stepEnd } from '../../../animation/src/player/player-clock.js';
import { capture, isolatedPage, launchLocalBrowser } from './browser.js';
import type { VideoSample } from './bytes.js';
import { type WebmCodec, WebmEncoderError, withVp8Fallback } from './encoding.js';
import { type ExportOptions, maxSeconds, prepareExport, type PreparedExport } from './input.js';
import { BrowserJobSlot, writeJob } from './lifecycle.js';
import { CustomMemoryError, watchCustomBrowser } from './memory.js';
import { muxMp4 } from './mp4.js';
import type { customValidator } from './page/custom.js';
import type { renderer } from './page/render.js';
import type { EncodedBatch } from './page/video-encoder.js';
import { renderSvgStoryboard } from './svg-storyboard.js';
import {
  composeTimeline,
  frameCount,
  frameDuration,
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

const browserSlot = new BrowserJobSlot();
const customDeadline = 5000;
const maxOutputBytes = 96 * 1024 * 1024;
interface ExportJob {
  signal: AbortSignal;
  cleanup: Parameters<typeof writeJob>[2];
  outputDir: string | undefined;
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

async function validateCustom(browser: Browser, source: string, limit: (error: Error) => void) {
  if (Buffer.byteLength(source) > 65_536)
    throw new Error('Custom scene source must be at most 64 KiB.');
  const { page, blocked, worker } = await isolatedPage(browser, {
    width: 640,
    height: 360,
    theme: 'onmars',
    scheme: 'light',
    customSource: source,
  });
  await page.evaluate(() => globalThis.kimenCustomValidator.prepare());
  await capture(page);
  const timeoutMessage = 'Custom scene validation exceeded its 5-second time limit.';
  const stop = await watchCustomBrowser(browser, limit);
  try {
    return await within(
      (async () => {
        const report = await page.evaluate(
          ([moduleSource, url]) => globalThis.kimenCustomValidator.validate(moduleSource, url),
          [source, worker] as const,
        );
        const errors = new Set([...report.errors, ...blocked]);
        for (const index of report.heldSteps) {
          const surface = await page.evaluate(
            (step) => globalThis.kimenCustomValidator.heldPaintSurface(step),
            index,
          );
          const png = (await capture(page, { omitBackground: true })).toString('base64');
          const visible = await page.evaluate(
            ([image, background]) =>
              globalThis.kimenCustomValidator.hasVisiblePaint(image, background),
            [png, surface] as const,
          );
          if (!visible)
            errors.add(
              `Step ${String(index + 1)}: the reduced-motion step end contains no visible information.`,
            );
        }
        return { ok: errors.size === 0, errors: [...errors].slice(0, 30) };
      })(),
      customDeadline,
      timeoutMessage,
    );
  } catch (error) {
    if (error instanceof DeadlineError) return { ok: false, errors: [timeoutMessage] };
    if (error instanceof Error && /page crashed/iu.test(error.message))
      return {
        ok: false,
        errors: [
          'The custom-scene browser renderer crashed. Reduce allocations or try another Chromium build.',
        ],
      };
    throw error;
  } finally {
    await stop();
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

async function pngStoryboard(
  browser: Browser,
  options: PreparedExport,
  { signal, cleanup, outputDir }: ExportJob,
) {
  const { page } = await setup(browser, options);
  return writeJob(outputDir, signal, cleanup, async (directory) => {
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
        signal.throwIfAborted();
        total += bytes.length;
        if (total > maxOutputBytes)
          throw new Error('PNG storyboard exceeds 96 MiB. Use a smaller frame size.');
        const path = join(directory, `scene-${String(scene + 1)}-step-${String(step + 1)}.png`);
        await writeFile(path, bytes, { flag: 'wx', signal });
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
  codec: WebmCodec,
  signal: AbortSignal,
) {
  const { fps, width, height } = options;
  const count = frameCount(timeline.duration, fps);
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
      if (track.error && batch.codec !== 'avc') throw new WebmEncoderError(track.error);
    }
  }
  for (let index = 0; index < count; index += 1) {
    signal.throwIfAborted();
    await page.evaluate((time) => globalThis.kimenRenderer.render(time), frameTime(index, fps));
    const png = (await capture(page)).toString('base64');
    const timestamp = frameTimestamp(index, fps);
    const duration = frameDuration(index, fps, timeline.duration);
    if (index === 0) {
      collect(
        await page.evaluate(
          ([size, still, length, webmCodec]) =>
            globalThis.kimenRenderer.beginEncoding(size, still, length, webmCodec),
          [{ width, height, fps }, png, duration, codec] as const,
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
  const webm = tracks.get(codec);
  if (webm?.samples.length !== count || !webm.samples[0]?.key)
    throw new WebmEncoderError(`The WebM encoder did not return all ${String(count)} frames.`);
  const mp4 = tracks.get('avc');
  if (mp4 && (mp4.error || mp4.samples.length !== count || !mp4.samples[0]?.key || !mp4.config))
    mp4Unavailable = mp4.error ?? 'The H.264 encoder did not produce a complete track.';
  return { count, codec, webm, mp4, mp4Unavailable } as const;
}

async function renderVideo(
  browser: Browser,
  options: PreparedExport,
  { signal, cleanup, outputDir }: ExportJob,
) {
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
  await page.evaluate((plan) => {
    globalThis.kimenRenderer.setTimeline(plan);
  }, timeline);
  const { count, codec, webm, mp4, mp4Unavailable } = await withVp8Fallback(
    (codec) => encode(page, options, timeline, codec, signal),
    signal,
  );
  const srt = subtitles(timeline);
  return writeJob(outputDir, signal, cleanup, async (directory) => {
    const files: { webm: string; srt: string; mp4?: string } = {
      webm: join(directory, 'animation.webm'),
      srt: join(directory, 'animation.srt'),
    };
    await writeFile(files.webm, muxWebm(webm.samples, options, codec, timeline.duration), {
      flag: 'wx',
      signal,
    });
    await writeFile(files.srt, srt, { flag: 'wx', signal });
    if (mp4?.config && !mp4Unavailable) {
      files.mp4 = join(directory, 'animation.mp4');
      await writeFile(files.mp4, muxMp4(mp4.samples, options, mp4.config, timeline.duration), {
        flag: 'wx',
        signal,
      });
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

export async function runAnimationJob(
  request: AnimationRequest,
  signal: AbortSignal,
): Promise<Record<string, unknown>> {
  signal.throwIfAborted();
  const deadline = AbortSignal.timeout(
    request.kind === 'video' ? 300_000 : request.kind === 'custom' ? 30_000 : 60_000,
  );
  const resourceLimit = new AbortController();
  const job = AbortSignal.any([signal, deadline, resourceLimit.signal]);
  const open = () => launchLocalBrowser(job, request.kind === 'custom');
  try {
    if (request.kind === 'custom')
      return await browserSlot.run(open, job, (browser) =>
        validateCustom(browser, request.source, (error) => {
          resourceLimit.abort(error);
        }),
      );
    const options = prepareExport(request.options);
    const outputDir = request.options.outputDir;
    if (request.kind === 'video')
      return await browserSlot.run(open, job, (browser, signal, cleanup) =>
        renderVideo(browser, options, { signal, cleanup, outputDir }),
      );
    // The agent-tools SVG renderer plugs into this branch of the shared format switch.
    if (request.format === 'svg')
      return { format: 'svg', frames: await renderSvgStoryboard(options) };
    return await browserSlot.run(open, job, (browser, signal, cleanup) =>
      pngStoryboard(browser, options, { signal, cleanup, outputDir }),
    );
  } catch (error) {
    if (error instanceof CustomMemoryError) return { ok: false, errors: [error.message] };
    if (deadline.aborted && job.reason === deadline.reason) {
      const limits = { video: '5-minute', storyboard: '60-second', custom: '30-second' };
      throw new Error(`The Animation job exceeded its ${limits[request.kind]} time limit.`, {
        cause: error,
      });
    }
    throw error;
  }
}
