interface Element {
  id: number;
  start: number;
  end: number;
}

export function ebmlVint(
  bytes: Uint8Array,
  offset: number,
  keepMarker: boolean,
): { length: number; value: number } {
  const byte = bytes[offset] ?? 0;
  if (!byte) throw new Error('Invalid EBML marker');
  const length = Math.clz32(byte) - 23;
  let value = keepMarker ? byte : byte ^ (0x80 >> (length - 1));
  for (let i = 1; i < length; i += 1) value = value * 256 + (bytes[offset + i] ?? 0);
  return { length, value };
}

export function elements(bytes: Uint8Array, start = 0, end = bytes.length): Element[] {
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

export function payload(bytes: Uint8Array, tree: Element[], id: number): Uint8Array {
  const node = tree.find((element) => element.id === id);
  if (!node) throw new Error(`Missing EBML element ${id.toString(16)}`);
  return bytes.subarray(node.start, node.end);
}

export function uint(bytes: Uint8Array): number {
  return bytes.reduce((value, byte) => value * 256 + byte, 0);
}

export interface Box {
  kind: string;
  body: number;
  end: number;
}

export function boxes(view: DataView, start = 0, end = view.byteLength): Box[] {
  const found: Box[] = [];
  for (let cursor = start; cursor < end; ) {
    const size = view.getUint32(cursor);
    const kind = String.fromCharCode(
      ...new Uint8Array(view.buffer, view.byteOffset + cursor + 4, 4),
    );
    if (size < 8 || cursor + size > end) throw new Error(`Invalid MP4 box ${kind}`);
    found.push({ kind, body: cursor + 8, end: cursor + size });
    cursor += size;
  }
  return found;
}

export function pick(tree: Box[], kind: string): Box {
  const box = tree.find((candidate) => candidate.kind === kind);
  if (!box) throw new Error(`Missing MP4 box ${kind}`);
  return box;
}

interface Packet {
  readonly timestamp: number;
  readonly key: boolean;
  readonly bytes: Uint8Array;
}

interface Track {
  readonly codec: string;
  readonly description?: Buffer;
  readonly samples: readonly Packet[];
}

export function readWebm(bytes: Uint8Array): Track {
  const segment = payload(bytes, elements(bytes), 0x18538067);
  const children = elements(segment);
  const tracks = payload(segment, children, 0x1654ae6b);
  const track = payload(tracks, elements(tracks), 0xae);
  const id = new TextDecoder().decode(payload(track, elements(track), 0x86));
  if (id !== 'V_VP8' && id !== 'V_VP9') throw new Error(`Unexpected WebM codec ${id}`);
  const info = payload(segment, children, 0x1549a966);
  const nanoseconds = uint(payload(info, elements(info), 0x2ad7b1));
  const samples = children
    .filter(({ id }) => id === 0x1f43b675)
    .map(({ start, end }): Packet => {
      const cluster = elements(segment, start, end);
      const time = uint(payload(segment, cluster, 0xe7));
      const simple = cluster.some(({ id }) => id === 0xa3);
      const group = simple ? undefined : payload(segment, cluster, 0xa0);
      const block = group ? payload(group, elements(group), 0xa1) : payload(segment, cluster, 0xa3);
      const relative = new DataView(block.buffer, block.byteOffset, block.byteLength).getInt16(1);
      return {
        timestamp: Math.round(((time + relative) * nanoseconds) / 1000),
        key: group ? !elements(group).some(({ id }) => id === 0xfb) : block[3] === 0x80,
        bytes: block.subarray(4),
      };
    });
  return { codec: id === 'V_VP8' ? 'vp8' : 'vp09.00.41.08', samples };
}

export function readMp4(bytes: Uint8Array): Track {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const children = (box: Box) => boxes(view, box.body, box.end);
  const root = boxes(view);
  const track = children(pick(children(pick(root, 'moov')), 'trak'));
  const media = children(pick(track, 'mdia'));
  const ticks = view.getUint32(pick(media, 'mdhd').body + 12);
  const table = children(pick(children(pick(media, 'minf')), 'stbl'));
  if (table.some(({ kind }) => kind === 'ctts'))
    throw new Error('Expected an AVC track with identical decode and presentation timestamps');

  const stsd = pick(table, 'stsd');
  const avc = pick(boxes(view, stsd.body + 8, stsd.end), 'avc1');
  const config = pick(boxes(view, avc.body + 78, avc.end), 'avcC');
  const description = Buffer.from(bytes.subarray(config.body, config.end));
  const sizes = pick(table, 'stsz').body;
  const fixedSize = view.getUint32(sizes + 4);
  const count = view.getUint32(sizes + 8);
  const sync = pick(table, 'stss').body;
  const keys = new Set(
    Array.from({ length: view.getUint32(sync + 4) }, (_, index) =>
      view.getUint32(sync + 8 + index * 4),
    ),
  );

  const chunks = pick(table, 'stco').body;
  const mdat = pick(root, 'mdat');
  let offset = view.getUint32(chunks + 8);
  if (view.getUint32(chunks + 4) !== 1 || offset !== mdat.body)
    throw new Error('Expected one MP4 chunk at the start of mdat');
  const clock = pick(table, 'stts');
  let time = 0;
  const samples: Packet[] = [];
  for (let cursor = clock.body + 8; cursor < clock.end; cursor += 8) {
    const run = view.getUint32(cursor);
    const duration = view.getUint32(cursor + 4);
    for (let index = 0; index < run; index += 1) {
      const size = fixedSize || view.getUint32(sizes + 12 + samples.length * 4);
      samples.push({
        timestamp: Math.round((time * 1_000_000) / ticks),
        key: keys.has(samples.length + 1),
        bytes: bytes.subarray(offset, offset + size),
      });
      offset += size;
      time += duration;
    }
  }
  if (samples.length !== count || offset !== mdat.end)
    throw new Error('MP4 timing and sample sizes do not account for every packet');
  return { codec: `avc1.${description.toString('hex', 1, 4)}`, description, samples };
}
