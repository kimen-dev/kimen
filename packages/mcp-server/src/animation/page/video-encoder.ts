import type { VideoSize } from '../bytes.js';
import type { WebmCodec } from '../encoding.js';

type Codec = WebmCodec | 'avc';
interface Packet {
  readonly timestamp: number;
  readonly key: boolean;
  readonly base64: string;
}

interface Encoding {
  readonly codec: Codec;
  readonly encoder: VideoEncoder;
  readonly packets: Packet[];
  queued: number;
  config?: string;
  error?: string;
}
export interface EncodedBatch {
  readonly codec: Codec;
  readonly packets: readonly Packet[];
  readonly config?: string;
  readonly error?: string;
}
interface EncoderOutput {
  readonly batches: EncodedBatch[];
  readonly mp4Unavailable?: string;
}

let encoders: Encoding[] = [];
let mp4Unavailable: string | undefined;
const maxEncodedBytes = 96 * 1024 * 1024;
let encodedBytes = 0;

function base64(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 16_384)
    binary += String.fromCharCode(...bytes.subarray(index, index + 16_384));
  return btoa(binary);
}

function descriptionBytes(description: AllowSharedBufferSource): Uint8Array {
  return ArrayBuffer.isView(description)
    ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
    : new Uint8Array(description);
}

async function bitmap(png: string) {
  const bytes = Uint8Array.from(atob(png), (character) => character.charCodeAt(0));
  return createImageBitmap(new Blob([bytes], { type: 'image/png' }));
}

function collect() {
  const batches: EncodedBatch[] = encoders.map(({ codec, packets, config, error }) => ({
    codec,
    packets: packets.splice(0),
    ...(config ? { config } : {}),
    ...(error ? { error } : {}),
  }));
  return { batches, ...(mp4Unavailable ? { mp4Unavailable } : {}) };
}

async function tryEncoder(
  codec: Codec,
  config: VideoEncoderConfig,
  first: VideoFrame,
): Promise<Encoding | undefined> {
  let state: Encoding | undefined;
  try {
    if (!(await VideoEncoder.isConfigSupported(config)).supported) return undefined;
    const packets: Packet[] = [];
    const encoder = new VideoEncoder({
      output(chunk, metadata) {
        if (!state || state.error) return;
        encodedBytes += chunk.byteLength;
        if (encodedBytes > maxEncodedBytes) {
          state.error = 'Encoded video exceeds 96 MiB. Export a shorter or smaller piece.';
          return;
        }
        const description = metadata?.decoderConfig?.description;
        if (codec === 'avc' && description) {
          const config64 = base64(descriptionBytes(description));
          if (state.config && state.config !== config64) {
            state.error = 'The H.264 decoder configuration changed during export.';
            return;
          }
          state.config = config64;
        }
        const bytes = new Uint8Array(chunk.byteLength);
        chunk.copyTo(bytes);
        packets.push({
          timestamp: chunk.timestamp,
          key: chunk.type === 'key',
          base64: base64(bytes),
        });
      },
      error(error) {
        if (state) state.error = error.message;
      },
    });
    state = { codec, encoder, packets, queued: 0 };
    encoder.configure(config);
    encoder.encode(first, { keyFrame: true });
    await encoder.flush();
    if (!state.error && packets.length === 1 && (codec !== 'avc' || state.config)) return state;
  } catch {
    // A supported config may still fail when the browser starts the encoder.
  }
  if (state && state.encoder.state !== 'closed') state.encoder.close();
  return undefined;
}

export async function beginEncoding(
  size: VideoSize,
  png: string,
  duration: number,
  codec: WebmCodec,
): Promise<EncoderOutput> {
  if (typeof VideoEncoder === 'undefined')
    throw new Error(
      'This browser does not expose WebCodecs VideoEncoder. Use a current Chromium or Google Chrome.',
    );
  for (const { encoder } of encoders) {
    if (encoder.state !== 'closed') encoder.close();
  }
  encoders = [];
  encodedBytes = 0;
  mp4Unavailable = undefined;
  const { width, height, fps } = size;
  const image = await bitmap(png);
  const first = new VideoFrame(image, { timestamp: 0, duration });
  try {
    const common = {
      width,
      height,
      framerate: fps,
      bitrate: Math.max(250_000, Math.min(8_000_000, Math.round((width * height * fps) / 10))),
      latencyMode: 'quality' as const,
    };
    const webm = await tryEncoder(
      codec,
      { ...common, codec: codec === 'vp9' ? 'vp09.00.41.08' : 'vp8' },
      first,
    );
    if (!webm)
      return {
        batches: [
          { codec, packets: [], error: 'The WebCodecs encoder could not encode the first frame.' },
        ],
      };
    encoders = [webm];
    const avc = await tryEncoder(
      'avc',
      {
        ...common,
        codec: 'avc1.42002a',
        avc: { format: 'avc' },
      },
      first,
    );
    if (avc) encoders.push(avc);
    else
      mp4Unavailable =
        'The browser has no usable H.264 WebCodecs encoder for these dimensions and frame rate.';
    return collect();
  } finally {
    first.close();
    image.close();
  }
}

export async function encodeStill(
  png: string,
  timestamp: number,
  duration: number,
  keyFrame: boolean,
): Promise<EncoderOutput> {
  const image = await bitmap(png);
  const frame = new VideoFrame(image, { timestamp, duration });
  try {
    await Promise.all(
      encoders.map(async (state) => {
        if (state.error) return;
        try {
          state.encoder.encode(frame, { keyFrame });
          state.queued += 1;
          if (state.queued >= 6) {
            await state.encoder.flush();
            state.queued = 0;
          }
        } catch (error) {
          state.error = String(error);
        }
      }),
    );
    return collect();
  } finally {
    frame.close();
    image.close();
  }
}

export async function finishEncoding(): Promise<EncoderOutput> {
  await Promise.all(
    encoders.map(async (state) => {
      if (!state.error) {
        try {
          await state.encoder.flush();
        } catch (error) {
          state.error = String(error);
        }
      }
      if (state.encoder.state !== 'closed') state.encoder.close();
    }),
  );
  return collect();
}
