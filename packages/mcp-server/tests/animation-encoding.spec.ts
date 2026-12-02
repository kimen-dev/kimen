// @spec:276-animation-video-export
import { expect, it, vi } from 'vitest';

import { WebmEncoderError, withVp8Fallback } from '../src/animation/encoding.js';

it('S1: retries the complete export in VP8 when VP9 fails after its first chunk', async () => {
  const submitted: string[] = [];
  const attempt = (codec: 'vp8' | 'vp9') => {
    const packets = [];
    for (let frame = 0; frame < 5; frame += 1) {
      submitted.push(`${codec}:${String(frame)}`);
      if (codec === 'vp9' && frame === 3)
        return Promise.reject(new WebmEncoderError('Missing frame.'));
      packets.push(frame);
    }
    return Promise.resolve({ codec, packets });
  };
  await expect(withVp8Fallback(attempt, new AbortController().signal)).resolves.toEqual({
    codec: 'vp8',
    packets: [0, 1, 2, 3, 4],
  });
  expect(submitted).toEqual([
    'vp9:0',
    'vp9:1',
    'vp9:2',
    'vp9:3',
    'vp8:0',
    'vp8:1',
    'vp8:2',
    'vp8:3',
    'vp8:4',
  ]);
});

it('S1: does not retry an abandoned video job', async () => {
  const controller = new AbortController();
  const attempt = vi.fn(() => {
    controller.abort(new Error('Cancelled export'));
    return Promise.reject(new WebmEncoderError('The encoder stopped.'));
  });
  await expect(withVp8Fallback(attempt, controller.signal)).rejects.toThrow('Cancelled export');
  expect(attempt).toHaveBeenCalledTimes(1);
});

it('S1: preserves non-encoder errors without replaying the render', async () => {
  const attempt = vi.fn(() => Promise.reject(new Error('Screenshot failed')));
  await expect(withVp8Fallback(attempt, new AbortController().signal)).rejects.toThrow(
    'Screenshot failed',
  );
  expect(attempt).toHaveBeenCalledTimes(1);
});

it('S1 S2: bounds quality-mode encoding and reports when AVC is unavailable', async () => {
  const submitted: number[] = [];
  const configured: VideoEncoderConfig[] = [];
  const flushSizes: number[] = [];
  class FakeFrame {
    constructor(
      _image: unknown,
      readonly timing: VideoFrameInit & { timestamp: number },
    ) {}
    close() {
      /* No underlying browser resource in this fixture. */
    }
  }
  class FakeEncoder {
    static isConfigSupported(config: VideoEncoderConfig) {
      return Promise.resolve({ supported: config.codec === 'vp8' });
    }
    readonly pending: { timestamp: number; key: boolean }[] = [];
    state = 'configured';
    constructor(readonly sink: VideoEncoderInit) {}
    configure(config: VideoEncoderConfig) {
      configured.push(config);
    }
    encode(frame: FakeFrame, options: VideoEncoderEncodeOptions) {
      this.pending.push({ timestamp: frame.timing.timestamp, key: options.keyFrame === true });
    }
    flush() {
      flushSizes.push(this.pending.length);
      for (const { timestamp, key } of this.pending.splice(0)) {
        this.sink.output({
          timestamp,
          duration: null,
          type: key ? 'key' : 'delta',
          byteLength: 1,
          copyTo(destination: Uint8Array) {
            destination[0] = 0;
          },
        });
      }
      return Promise.resolve();
    }
    close() {
      this.state = 'closed';
    }
  }

  vi.stubGlobal('VideoFrame', FakeFrame);
  vi.stubGlobal('VideoEncoder', FakeEncoder);
  vi.stubGlobal('createImageBitmap', () =>
    Promise.resolve({
      close() {
        /* No underlying browser resource in this fixture. */
      },
    }),
  );
  try {
    const { beginEncoding, encodeStill, finishEncoding } = await import(
      '../src/animation/page/video-encoder.js'
    );
    const capture = (batch: Awaited<ReturnType<typeof beginEncoding>>) => {
      for (const track of batch.batches) {
        expect(track.error).toBeUndefined();
        submitted.push(...track.packets.map(({ timestamp }) => timestamp));
      }
    };
    const first = await beginEncoding({ width: 160, height: 90, fps: 24 }, '', 41_667, 'vp8');
    expect(first.batches.map(({ codec }) => codec)).toEqual(['vp8']);
    expect(first.mp4Unavailable).toMatch(/no usable H\.264/iu);
    capture(first);
    for (let frame = 1; frame <= 13; frame += 1)
      capture(await encodeStill('', Math.round((frame * 1_000_000) / 24), 41_667, false));
    capture(await finishEncoding());
    expect(configured).toEqual([expect.objectContaining({ codec: 'vp8', latencyMode: 'quality' })]);
    expect(flushSizes).toEqual([1, 6, 6, 1]);
    expect(submitted).toEqual(
      Array.from({ length: 14 }, (_, frame) => Math.round((frame * 1_000_000) / 24)),
    );
  } finally {
    vi.unstubAllGlobals();
  }
});
