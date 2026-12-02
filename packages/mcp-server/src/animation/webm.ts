import { concatBytes, uintBytes, type VideoSample, type VideoSize } from './bytes.js';
import { frameTimestamp } from './timeline.js';

const text = new TextEncoder();
const microsecondScale = 1_000;

function width(value: number, bits = 8, reserved = 0): number {
  let bytes = 1;
  while (value >= 2 ** (bits * bytes) - reserved) bytes += 1;
  return bytes;
}

function element(id: number, ...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const size = parts.reduce((sum, item) => sum + item.length, 0);
  const sizeWidth = width(size, 7, 1); // The all-ones value means unknown length.
  return concatBytes([
    uintBytes(id, width(id)),
    uintBytes(size + 2 ** (7 * sizeWidth), sizeWidth),
    ...parts,
  ]);
}

function integer(id: number, value: number) {
  return element(id, uintBytes(value, width(value)));
}

function string(id: number, value: string) {
  return element(id, text.encode(value));
}

function float(id: number, value: number) {
  const number = new DataView(new ArrayBuffer(8));
  number.setFloat64(0, value);
  return element(id, new Uint8Array(number.buffer));
}

function seekHead(info: number, tracks: number, cues: number) {
  const seek = (id: number, position: number) =>
    element(0x4dbb, element(0x53ab, uintBytes(id, 4)), element(0x53ac, uintBytes(position, 4)));
  return element(
    0x114d9b74,
    seek(0x1549a966, info),
    seek(0x1654ae6b, tracks),
    seek(0x1c53bb6b, cues),
  );
}

/** Single-track, seekable WebM. Absolute times use the same microsecond clock as WebCodecs. */
export function muxWebm(
  samples: readonly VideoSample[],
  { width: pixelWidth, height, fps }: VideoSize,
  codec: 'vp8' | 'vp9',
  duration = samples.length / fps,
): Uint8Array<ArrayBuffer> {
  if (!samples[0]?.key) throw new Error('WebM requires an initial key frame.');
  const header = element(
    0x1a45dfa3,
    integer(0x4286, 1),
    integer(0x42f7, 1),
    integer(0x42f2, 4),
    integer(0x42f3, 8),
    string(0x4282, 'webm'),
    integer(0x4287, 4),
    integer(0x4285, 2),
  );
  const end = Math.round(duration * 1_000_000);
  const info = element(
    0x1549a966,
    integer(0x2ad7b1, microsecondScale),
    float(0x4489, end),
    string(0x4d80, 'Kimen'),
    string(0x5741, 'Kimen'),
  );
  const tracks = element(
    0x1654ae6b,
    element(
      0xae,
      integer(0xd7, 1),
      integer(0x73c5, 1),
      integer(0x83, 1),
      integer(0x9c, 0),
      string(0x86, codec === 'vp9' ? 'V_VP9' : 'V_VP8'),
      integer(0x23e383, Math.round(1_000_000_000 / fps)),
      element(0xe0, integer(0xb0, pixelWidth), integer(0xba, height)),
    ),
  );

  const clusters: Uint8Array[] = [];
  const cues: Uint8Array[] = [];
  const infoOffset = seekHead(0, 0, 0).length;
  const tracksOffset = infoOffset + info.length;
  let offset = tracksOffset + tracks.length;
  for (const [index, sample] of samples.entries()) {
    // At 24 fps a frame interval alone exceeds the signed 16-bit block offset.
    const time = frameTimestamp(index, fps);
    const shortened = index === samples.length - 1 && end < frameTimestamp(index + 1, fps);
    const blockHeader = Uint8Array.of(0x81, 0, 0, !shortened && sample.key ? 0x80 : 0);
    const block = shortened
      ? element(
          0xa0,
          element(0xa1, blockHeader, sample.bytes),
          integer(0x9b, end - time),
          ...(sample.key
            ? []
            : [element(0xfb, uintBytes(2 ** 32 + frameTimestamp(index - 1, fps) - time, 4))]),
        )
      : element(0xa3, blockHeader, sample.bytes);
    if (sample.key) {
      cues.push(
        element(0xbb, integer(0xb3, time), element(0xb7, integer(0xf7, 1), integer(0xf1, offset))),
      );
    }
    const cluster = element(0x1f43b675, integer(0xe7, time), block);
    clusters.push(cluster);
    offset += cluster.length;
  }
  return concatBytes([
    header,
    element(
      0x18538067,
      seekHead(infoOffset, tracksOffset, offset),
      info,
      tracks,
      ...clusters,
      element(0x1c53bb6b, ...cues),
    ),
  ]);
}
