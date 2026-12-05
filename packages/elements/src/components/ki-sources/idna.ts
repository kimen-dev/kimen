import { mappingData, propertyData, replacementData } from './idna-data.generated.js';

const punycodeDigits = 'abcdefghijklmnopqrstuvwxyz0123456789';
const basicCodePointLimit = 0x80;
const punycodeBase = 36;
const initialBias = 72;

function threshold(weight: number, bias: number): number {
  return Math.min(26, Math.max(1, weight - bias));
}

// Bias adaptation from RFC 3492 §6.1.
function adaptBias(delta: number, length: number, first: boolean): number {
  delta = Math.floor(delta / (first ? 700 : 2));
  delta += Math.floor(delta / length);
  let bias = 0;
  while (delta > 455) {
    delta = Math.floor(delta / 35);
    bias += punycodeBase;
  }
  return bias + Math.floor((punycodeBase * delta) / (delta + 38));
}

function encodeLabel(label: string): string {
  const points = Array.from(label, (char) => char.codePointAt(0) ?? 0);
  let encoded = label.replaceAll(/\P{ASCII}/gu, '');
  const basic = encoded.length;
  if (basic) encoded += '-';
  let handled = basic;
  let next = basicCodePointLimit;
  let delta = 0;
  let bias = initialBias;
  while (handled < points.length) {
    let minimum = Infinity;
    for (const point of points) if (point >= next && point < minimum) minimum = point;
    delta += (minimum - next) * (handled + 1);
    next = minimum;
    for (const point of points) {
      if (point < next) delta += 1;
      if (point !== next) continue;
      let value = delta;
      for (let weight = punycodeBase; ; weight += punycodeBase) {
        const limit = threshold(weight, bias);
        if (value < limit) break;
        const radix = punycodeBase - limit;
        encoded += punycodeDigits.charAt(limit + ((value - limit) % radix));
        value = Math.floor((value - limit) / radix);
      }
      encoded += punycodeDigits.charAt(value);
      bias = adaptBias(delta, handled + 1, handled === basic);
      delta = 0;
      handled += 1;
    }
    delta += 1;
    next += 1;
  }
  return `xn--${encoded}`;
}

function decodeLabel(input: string): string | undefined {
  // Validate authored A-labels against the same Unicode policy as raw labels.
  const delimiter = input.lastIndexOf('-');
  if (delimiter === input.length - 1) return undefined;
  const points = Array.from(input.slice(0, Math.max(0, delimiter)), (char) => char.charCodeAt(0));
  let point = basicCodePointLimit;
  let index = 0;
  let bias = initialBias;
  let cursor = delimiter + 1;
  while (cursor < input.length) {
    const previous = index;
    let multiplier = 1;
    for (let weight = punycodeBase; ; weight += punycodeBase) {
      if (cursor === input.length) return undefined;
      const digit = punycodeDigits.indexOf(input.charAt(cursor++));
      if (digit < 0) return undefined;
      index += digit * multiplier;
      if (!Number.isSafeInteger(index)) return undefined;
      const limit = threshold(weight, bias);
      if (digit < limit) break;
      multiplier *= punycodeBase - limit;
    }
    const length = points.length + 1;
    bias = adaptBias(index - previous, length, previous === 0);
    point += Math.floor(index / length);
    if (point > 0x10ffff) return undefined;
    index %= length;
    points.splice(index++, 0, point);
  }
  return points.map((value) => String.fromCodePoint(value)).join('');
}

const packedDigits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const nonAscii = /\P{ASCII}/u;
const forbiddenDomain = /[\p{Cc} #%/:<>?@[\\\]^|]/u;

interface RangeTable {
  ends: number[];
  values: number[];
}

function decodeRanges(input: string): RangeTable {
  const ends = [];
  const values = [];
  let end = 0;
  let cursor = 0;
  function readNumber() {
    let value = 0;
    let shift = 0;
    for (;;) {
      const digit = packedDigits.indexOf(input.charAt(cursor++));
      value |= (digit & 31) << shift;
      if (digit < 32) return value;
      shift += 5;
    }
  }
  while (cursor < input.length) {
    end += 1 + readNumber();
    ends.push(end);
    values.push(readNumber());
  }
  return { ends, values };
}

function propertyAt({ ends, values }: RangeTable, point: number): number {
  let start = 0;
  let end = ends.length;
  while (start < end) {
    const middle = (start + end) >>> 1;
    if (point < (ends[middle] ?? 0)) end = middle;
    else start = middle + 1;
  }
  return values[start] ?? 0;
}

let mappings: RangeTable | undefined;
let properties: RangeTable | undefined;
let replacements: string[] | undefined;

function mapDomain(input: string, table: RangeTable): string | undefined {
  let mapped = '';
  for (const char of input) {
    const point = char.codePointAt(0) ?? 0;
    const action = propertyAt(table, point);
    if (action === 0) return undefined;
    if (action === 1) mapped += char;
    else if (action === 3) {
      // The generator verifies this expansion against the pinned IDNA table.
      mapped += char.normalize('NFKC').replaceAll(/[A-Z]/gu, (letter) => letter.toLowerCase());
    } else if (action & 1) {
      replacements ??= replacementData.split('\0');
      const replacement = replacements[(action - 5) >>> 1];
      if (replacement === undefined) return undefined;
      mapped += replacement;
    } else if (action >= 4) {
      // The table stores single-code-point mappings as signed deltas.
      const offset = (action - 4) >>> 1;
      const delta = offset & 1 ? -(offset + 1) / 2 : offset / 2;
      mapped += String.fromCodePoint(point + delta);
    }
  }
  return mapped.normalize('NFC');
}

const bidi = {
  ltr: 0,
  rtl: 1,
  arabicNumber: 2,
  europeanNumber: 3,
  nonspacingMark: 4,
  neutral: 5,
  other: 6,
};
const bidiMask = 7;
const joiningMask = 7;
const mark = 1 << 6;
const virama = 1 << 7;
const transparentJoining = 4;
const zeroWidthNonJoiner = 0x200c;
const zeroWidthJoiner = 0x200d;

function validJoiners(points: readonly number[], flags: readonly number[]): boolean {
  const joining = (index: number) => ((flags[index] ?? 0) >>> 3) & joiningMask;
  for (const [index, point] of points.entries()) {
    if (point !== zeroWidthJoiner && point !== zeroWidthNonJoiner) continue;
    if ((flags[index - 1] ?? 0) & virama) continue;
    if (point === zeroWidthJoiner) return false;

    // RFC 5892 Appendix A.1.1. Only transparent joining types can intervene.
    let before = index - 1;
    let after = index + 1;
    while (joining(before) === transparentJoining) before -= 1;
    while (joining(after) === transparentJoining) after += 1;
    if (!(joining(before) & 1) || !(joining(after) & 2)) return false;
  }
  return true;
}

function validBidi(flags: readonly number[]): boolean {
  if (!flags.length) return true;
  const first = (flags[0] ?? 0) & bidiMask;
  if (first !== bidi.ltr && first !== bidi.rtl) return false;

  let last = first;
  let directions = 0;
  for (const flag of flags) {
    const direction = flag & bidiMask;
    directions |= 1 << direction;
    if (direction !== bidi.nonspacingMark) last = direction;
  }
  if (directions & (1 << bidi.other)) return false;
  const rtl = 1 << bidi.rtl;
  const an = 1 << bidi.arabicNumber;
  const en = 1 << bidi.europeanNumber;
  if (first === bidi.ltr) {
    return !(directions & (rtl | an)) && (last === bidi.ltr || last === bidi.europeanNumber);
  }
  return (
    !(directions & 1) &&
    (directions & (an | en)) !== (an | en) &&
    Boolean((rtl | an | en) & (1 << last))
  );
}

/** Nontransitional UTS #46 for HTTP(S) hosts, with ContextJ and RFC 5893 bidi checks. */
export function domainToAscii(input: string): string | undefined {
  const asciiInput = !nonAscii.test(input);
  if (asciiInput) {
    const ascii = input.toLowerCase();
    if (!/(?:^|\.)xn--/u.test(ascii)) {
      return forbiddenDomain.test(ascii) ? undefined : ascii;
    }
  }
  const mapping = (mappings ??= decodeRanges(mappingData));
  const types = (properties ??= decodeRanges(propertyData));
  const domain = mapDomain(input, mapping);
  if (!domain || forbiddenDomain.test(domain)) return undefined;

  const asciiLabels = [];
  const bidiLabels = [];
  let bidiDomain = false;
  for (const label of domain.split('.')) {
    const encoded = label.startsWith('xn--');
    if (encoded && nonAscii.test(label)) return undefined;
    // The URL parsers preserve a leading delimiter on an otherwise valid
    // ASCII A-label. For validation only, strip it when it has no basic text.
    const ace =
      asciiInput && label.startsWith('xn---') && label.lastIndexOf('-') === 4
        ? label.slice(5)
        : label.slice(4);
    const unicode = encoded ? decodeLabel(ace) : label;
    if (unicode === undefined) return undefined;
    if (
      encoded &&
      (!nonAscii.test(unicode) ||
        unicode.includes('.') ||
        unicode.normalize('NFC') !== unicode ||
        unicode.startsWith('xn--') ||
        encodeLabel(unicode) !== `xn--${ace}`)
    )
      return undefined;

    const points = Array.from(unicode, (char) => char.codePointAt(0) ?? 0);
    if (encoded && points.some((point) => propertyAt(mapping, point) !== 1)) return undefined;
    const flags = points.map((point) => propertyAt(types, point));
    if ((flags[0] ?? 0) & mark || !validJoiners(points, flags)) return undefined;
    if (
      flags.some((flag) => {
        const direction = flag & bidiMask;
        return direction === bidi.rtl || direction === bidi.arabicNumber;
      })
    )
      bidiDomain = true;
    bidiLabels.push(flags);
    asciiLabels.push(!encoded && nonAscii.test(label) ? encodeLabel(label) : label);
  }
  if (bidiDomain && !bidiLabels.every(validBidi)) return undefined;
  return asciiLabels.join('.');
}
