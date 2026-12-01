// @spec:276-animation-video-export
import { describe, expect, it } from 'vitest';

import { muxMp4 } from '../src/animation/mp4.js';
import {
  composeTimeline,
  frameCount,
  frameTime,
  frameTimestamp,
  subtitles,
} from '../src/animation/timeline.js';
import { muxWebm } from '../src/animation/webm.js';

interface Element {
  id: number;
  start: number;
  end: number;
}

function ebmlVint(bytes: Uint8Array, offset: number, keepMarker: boolean) {
  const byte = bytes[offset] ?? 0;
  if (!byte) throw new Error('Invalid EBML marker');
  const length = Math.clz32(byte) - 23;
  let value = keepMarker ? byte : byte ^ (0x80 >> (length - 1));
  for (let i = 1; i < length; i += 1) value = value * 256 + (bytes[offset + i] ?? 0);
  return { length, value };
}

function elements(bytes: Uint8Array, start = 0, end = bytes.length): Element[] {
  const found: Element[] = [];
  for (let cursor = start; cursor < end; ) {
    const id = ebmlVint(bytes, cursor, true);
    const size = ebmlVint(bytes, cursor + id.length, false);
    const body = cursor + id.length + size.length;
    cursor = body + size.value;
    if (cursor > end) throw new Error('EBML element exceeds its parent');
    found.push({ id: id.value, start: body, end: cursor });
  }
  return found;
}

function payload(bytes: Uint8Array, tree: Element[], id: number): Uint8Array {
  const node = tree.find((element) => element.id === id);
  if (!node) throw new Error(`Missing EBML element ${id.toString(16)}`);
  return bytes.subarray(node.start, node.end);
}

function uint(bytes: Uint8Array): number {
  return bytes.reduce((value, byte) => value * 256 + byte, 0);
}

interface Box {
  kind: string;
  body: number;
  end: number;
}

function boxes(view: DataView, start = 0, end = view.byteLength): Box[] {
  const found: Box[] = [];
  for (let cursor = start; cursor < end; ) {
    const size = view.getUint32(cursor);
    const kind = String.fromCharCode(...new Uint8Array(view.buffer, cursor + 4, 4));
    if (size < 8 || cursor + size > end) throw new Error(`Invalid MP4 box ${kind}`);
    found.push({ kind, body: cursor + 8, end: cursor + size });
    cursor += size;
  }
  return found;
}

function pick(tree: Box[], kind: string): Box {
  const box = tree.find((candidate) => candidate.kind === kind);
  if (!box) throw new Error(`Missing MP4 box ${kind}`);
  return box;
}

const configuration = Uint8Array.of(1, 66, 0, 42, 255, 225, 0, 2, 103, 1, 1, 0, 2, 104, 0);
const samples = Array.from({ length: 121 }, (_, index) => ({
  bytes: Uint8Array.of(0, 0, 0, 1, index),
  key: index % 24 === 0,
}));

describe.each([24, 30, 60] as const)('Animation export at %i fps', (fps) => {
  it('S1: frame time comes from the index and does not drift', () => {
    expect(frameTime(37, fps)).toBe(37 / fps);
    expect(frameCount(2.001, fps)).toBe(fps * 2 + 1);
    expect(frameTimestamp(fps * 25, fps)).toBe(25_000_000);
    const durations = Array.from(
      { length: fps },
      (_, i) => frameTimestamp(i + 1, fps) - frameTimestamp(i, fps),
    );
    expect(durations.reduce((sum, duration) => sum + duration, 0)).toBe(1_000_000);
  });

  it('S1: WebM contains every packet and its rounded microsecond timestamp', () => {
    const bytes = muxWebm(samples, { width: 640, height: 360, fps }, 'vp9');
    const root = elements(bytes);
    expect(root.map(({ id }) => id)).toEqual([0x1a45dfa3, 0x18538067]);
    const segment = payload(bytes, root, 0x18538067);
    const children = elements(segment);
    const info = payload(segment, children, 0x1549a966);
    const duration = payload(info, elements(info), 0x4489);
    expect(uint(payload(info, elements(info), 0x2ad7b1))).toBe(1000);
    expect(
      new DataView(duration.buffer, duration.byteOffset, duration.byteLength).getFloat64(0),
    ).toBe(Math.round((samples.length * 1_000_000) / fps));
    const tracks = payload(segment, children, 0x1654ae6b);
    const track = payload(tracks, elements(tracks), 0xae);
    expect(new TextDecoder().decode(payload(track, elements(track), 0x86))).toBe('V_VP9');
    const decoded = children
      .filter(({ id }) => id === 0x1f43b675)
      .flatMap(({ start, end }) => {
        const blocks = elements(segment, start, end);
        const time = uint(payload(segment, blocks, 0xe7));
        return blocks
          .filter(({ id }) => id === 0xa3)
          .map((block) => {
            const sample = segment.subarray(block.start, block.end);
            const relative = new DataView(sample.buffer, sample.byteOffset).getInt16(1);
            return { time: time + relative, key: sample[3] === 0x80, bytes: sample.subarray(4) };
          });
      });
    expect(decoded).toEqual(
      samples.map((sample, i) => ({
        ...sample,
        time: Math.round((i * 1_000_000) / fps),
      })),
    );
    const seek = payload(segment, children, 0x114d9b74);
    const offsets = elements(seek).map((child) => {
      const fields = elements(seek, child.start, child.end);
      return [uint(payload(seek, fields, 0x53ab)), uint(payload(seek, fields, 0x53ac))];
    });
    expect(
      offsets.map(([tag, offset]) => ebmlVint(segment, offset ?? 0, true).value === tag),
    ).toEqual([true, true, true]);
    expect(offsets.map(([tag]) => tag)).toEqual([0x1549a966, 0x1654ae6b, 0x1c53bb6b]);
  });

  it('S2: MP4 carries an AVC track with exact sample and movie durations', () => {
    const bytes = muxMp4(samples, { width: 640, height: 360, fps }, configuration);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const tree = boxes(view);
    expect(tree.map(({ kind }) => kind)).toEqual(['ftyp', 'moov', 'mdat']);
    const children = (box: Box) => boxes(view, box.body, box.end);
    const moov = children(pick(tree, 'moov'));
    const movie = pick(moov, 'mvhd');
    const trak = children(pick(moov, 'trak'));
    const track = pick(trak, 'tkhd');
    const media = children(pick(trak, 'mdia'));
    const header = pick(media, 'mdhd');
    const table = children(pick(children(pick(media, 'minf')), 'stbl'));
    const clock = pick(table, 'stts');
    const ticks = view.getUint32(header.body + 12);
    const sampleDuration = view.getUint32(clock.body + 12);
    expect(view.getUint32(clock.body + 8)).toBe(samples.length);
    expect(sampleDuration * fps).toBe(ticks);
    expect(view.getUint32(header.body + 16)).toBe(samples.length * sampleDuration);
    expect(view.getUint32(movie.body + 16) * fps).toBe(
      samples.length * view.getUint32(movie.body + 12),
    );
    expect(view.getUint32(track.body + 20)).toBe(view.getUint32(movie.body + 16));
    expect(view.getUint32(pick(table, 'stco').body + 8)).toBe(pick(tree, 'mdat').body);
    const stsd = pick(table, 'stsd');
    const avc = pick(boxes(view, stsd.body + 8, stsd.end), 'avc1');
    const config = pick(boxes(view, avc.body + 78, avc.end), 'avcC');
    expect(bytes.slice(config.body, config.end)).toEqual(configuration);
    const keys = pick(table, 'stss');
    expect(view.getUint32(keys.body + 4)).toBe(6);
    expect(view.getUint32(keys.body + 12)).toBe(25);
    expect(bytes.slice(pick(tree, 'mdat').body)).toEqual(
      Uint8Array.from(samples.flatMap(({ bytes: packet }) => [...packet])),
    );
  });
});

it('S3: an outgoing cue spans its hold and the fade into the next scene', () => {
  const timeline = composeTimeline(
    [
      {
        duration: 2,
        cues: [
          [0, 'Code'],
          [1.01, 'Build'],
        ],
        transition: 'cut',
      },
      {
        duration: 3,
        cues: [
          [0, 'Test'],
          [1.5, 'Release'],
        ],
        transition: 'fade',
      },
    ],
    1.4,
    0.3,
  );
  expect(timeline.scenes.map(({ start }) => start)).toEqual([0, 3.7]);
  expect(timeline.duration).toBe(8.1);
  expect(subtitles(timeline)).toBe(
    '1\n00:00:00,000 --> 00:00:01,010\nCode\n\n' +
      '2\n00:00:01,010 --> 00:00:03,700\nBuild\n\n' +
      '3\n00:00:03,700 --> 00:00:05,200\nTest\n\n' +
      '4\n00:00:05,200 --> 00:00:08,100\nRelease\n',
  );
});

it('S1 S2 S3: a fractional final frame ends both containers at the caption endpoint', () => {
  const size = { width: 640, height: 360, fps: 24 } as const;
  const timeline = composeTimeline(
    [{ duration: 9.2, cues: [[0, 'Process']], transition: 'cut' }],
    0,
    0,
  );
  const pictures = Array.from({ length: 221 }, (_, index) => ({
    bytes: Uint8Array.of(index),
    key: index === 0,
  }));
  expect(subtitles(timeline)).toBe('1\n00:00:00,000 --> 00:00:09,200\nProcess\n');
  expect(frameCount(timeline.duration, size.fps)).toBe(pictures.length);
  const webm = muxWebm(pictures, size, 'vp8', timeline.duration);
  const segment = payload(webm, elements(webm), 0x18538067);
  const tree = elements(segment);
  const info = payload(segment, tree, 0x1549a966);
  const duration = payload(info, elements(info), 0x4489);
  expect(new DataView(duration.buffer, duration.byteOffset).getFloat64(0)).toBe(9_200_000);
  const last = tree.filter(({ id }) => id === 0x1f43b675).at(-1);
  if (!last) throw new Error('Missing final cluster');
  const finalCluster = segment.subarray(last.start, last.end);
  const block = payload(finalCluster, elements(finalCluster), 0xa0);
  expect(uint(payload(finalCluster, elements(finalCluster), 0xe7))).toBe(9_166_667);
  expect(uint(payload(block, elements(block), 0x9b))).toBe(33_333);
  expect(payload(block, elements(block), 0xa1).at(-1)).toBe(220);

  const mp4 = new DataView(muxMp4(pictures, size, configuration, timeline.duration).buffer);
  const inside = (parent: Box) => boxes(mp4, parent.body, parent.end);
  const movie = inside(pick(boxes(mp4), 'moov'));
  const header = pick(movie, 'mvhd');
  const track = inside(pick(movie, 'trak'));
  const media = inside(pick(track, 'mdia'));
  const mediaHeader = pick(media, 'mdhd');
  const clock = pick(inside(pick(inside(pick(media, 'minf')), 'stbl')), 'stts');
  const ticks = mp4.getUint32(mediaHeader.body + 12);
  expect(mp4.getUint32(header.body + 16) / mp4.getUint32(header.body + 12)).toBe(9.2);
  expect(mp4.getUint32(mediaHeader.body + 16) / ticks).toBe(9.2);
  expect(mp4.getUint32(clock.body + 4)).toBe(2);
  expect(mp4.getUint32(clock.body + 8)).toBe(220);
  expect(mp4.getUint32(clock.body + 12) * 24).toBe(ticks);
  expect(mp4.getUint32(clock.body + 16)).toBe(1);
  expect((220 * mp4.getUint32(clock.body + 12) + mp4.getUint32(clock.body + 20)) / ticks).toBe(9.2);
});
