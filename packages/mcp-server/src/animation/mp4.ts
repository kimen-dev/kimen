import { concatBytes, uintBytes, type VideoSample, type VideoSize } from './bytes.js';

const text = new TextEncoder();
const timescale = 3_000_000; // Divisible by the five frame rates and the microsecond clock.
const matrix = concatBytes([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));
const reserved = (size: number) => new Uint8Array(size);
function u32(value: number) {
  return uintBytes(value, 4);
}
function u16(value: number) {
  return uintBytes(value, 2);
}

function box(kind: string, ...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const size = parts.reduce((sum, part) => sum + part.length, 8);
  return concatBytes([u32(size), text.encode(kind), ...parts]);
}

function fullBox(kind: string, flags: number, ...parts: Uint8Array[]) {
  return box(kind, u32(flags), ...parts);
}

function sampleTable(
  samples: readonly VideoSample[],
  { width, height, fps }: VideoSize,
  configuration: Uint8Array,
  offset: number,
  duration: number,
) {
  const avc = box(
    'avc1',
    reserved(6),
    u16(1),
    reserved(16),
    u16(width),
    u16(height),
    u32(0x00480000),
    u32(0x00480000),
    reserved(4),
    u16(1),
    reserved(32),
    u16(0x18),
    u16(0xffff),
    box('avcC', configuration),
  );
  const keyFrames = samples.flatMap((sample, index) => (sample.key ? [u32(index + 1)] : []));
  const interval = timescale / fps;
  const last = duration - interval * (samples.length - 1);
  const intervals =
    last === interval || samples.length === 1
      ? [u32(1), u32(samples.length), u32(last)]
      : [u32(2), u32(samples.length - 1), u32(interval), u32(1), u32(last)];
  return box(
    'stbl',
    fullBox('stsd', 0, u32(1), avc),
    fullBox('stts', 0, ...intervals),
    fullBox('stsc', 0, u32(1), u32(1), u32(samples.length), u32(1)),
    fullBox(
      'stsz',
      0,
      u32(0),
      u32(samples.length),
      ...samples.map((sample) => u32(sample.bytes.length)),
    ),
    fullBox('stco', 0, u32(1), u32(offset)),
    fullBox('stss', 0, u32(keyFrames.length), ...keyFrames),
  );
}

/** Progressive MP4 with one AVC track, no composition-time offsets and moov first. */
export function muxMp4(
  samples: readonly VideoSample[],
  size: VideoSize,
  configuration: Uint8Array,
  end = samples.length / size.fps,
): Uint8Array<ArrayBuffer> {
  if (!samples[0]?.key || configuration[0] !== 1) {
    throw new Error('MP4 requires AVC decoder configuration and an initial key frame.');
  }
  const ftyp = box('ftyp', text.encode('isom'), u32(512), text.encode('isomiso2avc1mp41'));
  const duration = Math.round(end * timescale);
  const mvhd = fullBox(
    'mvhd',
    0,
    reserved(8),
    u32(timescale),
    u32(duration),
    u32(0x10000),
    u16(0x100),
    reserved(10),
    matrix,
    reserved(24),
    u32(2),
  );
  const tkhd = fullBox(
    'tkhd',
    7,
    reserved(8),
    u32(1),
    reserved(4),
    u32(duration),
    reserved(16),
    matrix,
    u32(size.width * 65536),
    u32(size.height * 65536),
  );
  const mdhd = fullBox('mdhd', 0, reserved(8), u32(timescale), u32(duration), u16(0x55c4), u16(0));
  const hdlr = fullBox(
    'hdlr',
    0,
    reserved(4),
    text.encode('vide'),
    reserved(12),
    text.encode('VideoHandler\0'),
  );
  const vmhd = fullBox('vmhd', 1, reserved(8));
  const dinf = box('dinf', fullBox('dref', 0, u32(1), fullBox('url ', 1)));
  const movie = (offset: number) =>
    box(
      'moov',
      mvhd,
      box(
        'trak',
        tkhd,
        box(
          'mdia',
          mdhd,
          hdlr,
          box('minf', vmhd, dinf, sampleTable(samples, size, configuration, offset, duration)),
        ),
      ),
    );
  const moov = movie(ftyp.length + movie(0).length + 8);
  return concatBytes([ftyp, moov, box('mdat', ...samples.map((sample) => sample.bytes))]);
}
