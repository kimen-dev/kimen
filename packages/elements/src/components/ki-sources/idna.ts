import {
  combiningClassData,
  decompositionData,
  mappingData,
  propertyData,
  replacementData,
} from './idna-data.generated.js';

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

interface RangeTable {
  ends: number[];
  values: number[];
}

function unpack(input: string): number[] {
  const values = [];
  let value = 0;
  let shift = 0;
  for (const char of input) {
    const digit = packedDigits.indexOf(char);
    value |= (digit & 31) << shift;
    if (digit < 32) {
      values.push(value);
      value = 0;
      shift = 0;
    } else {
      shift += 5;
    }
  }
  return values;
}

function decodeRanges(input: string): RangeTable {
  const packed = unpack(input);
  const ends = [];
  const values = [];
  let end = 0;
  for (let cursor = 0; cursor < packed.length; cursor += 2) {
    end += 1 + (packed[cursor] ?? 0);
    ends.push(end);
    values.push(packed[cursor + 1] ?? 0);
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

const combiningClasses = decodeRanges(combiningClassData);
const decompositions = new Map<number, readonly number[]>();
const compositions = new Map<number, number>();
const codePointCount = 0x110000;
const hangulBase = 0xac00;
const leadingBase = 0x1100;
const vowelBase = 0x1161;
const trailingBase = 0x11a7;
const leadingCount = 19;
const vowelCount = 21;
const trailingCount = 28;
const syllablesPerLeading = vowelCount * trailingCount;
const hangulCount = leadingCount * syllablesPerLeading;

function readDecompositions(): void {
  const packed = unpack(decompositionData);
  let point = 0;
  for (let cursor = 0; cursor < packed.length; cursor += 3) {
    point += packed[cursor] ?? 0;
    const taggedFirst = packed[cursor + 1] ?? 0;
    const first = taggedFirst >>> 1;
    const second = packed[cursor + 2] ?? 0;
    decompositions.set(point, second ? [first, second] : [first]);
    if (taggedFirst & 1) compositions.set(first * codePointCount + second, point);
  }
}

function decompose(point: number, output: number[]): void {
  const syllable = point - hangulBase;
  if (syllable >= 0 && syllable < hangulCount) {
    output.push(
      leadingBase + Math.floor(syllable / syllablesPerLeading),
      vowelBase + (Math.floor(syllable / trailingCount) % vowelCount),
    );
    const trailing = syllable % trailingCount;
    if (trailing) output.push(trailingBase + trailing);
    return;
  }
  const parts = decompositions.get(point);
  if (!parts) {
    output.push(point);
    return;
  }
  for (const part of parts) decompose(part, output);
}

function compose(first: number, second: number): number | undefined {
  const leading = first - leadingBase;
  const vowel = second - vowelBase;
  if (leading >= 0 && leading < leadingCount && vowel >= 0 && vowel < vowelCount) {
    return hangulBase + (leading * vowelCount + vowel) * trailingCount;
  }
  const syllable = first - hangulBase;
  const trailing = second - trailingBase;
  if (
    syllable >= 0 &&
    syllable < hangulCount &&
    syllable % trailingCount === 0 &&
    trailing > 0 &&
    trailing < trailingCount
  ) {
    return first + trailing;
  }
  return compositions.get(first * codePointCount + second);
}

/** UAX #15 canonical decomposition, stable reordering, and blocked composition. */
function normalizeNfc(input: string): string {
  const points: number[] = [];
  for (const char of input) decompose(char.codePointAt(0) ?? 0, points);

  const ordered: number[] = [];
  let marks: { point: number; ccc: number }[] = [];
  for (const point of points) {
    const ccc = propertyAt(combiningClasses, point);
    if (ccc) {
      marks.push({ point, ccc });
      continue;
    }
    for (const mark of marks.sort((a, b) => a.ccc - b.ccc)) ordered.push(mark.point);
    marks = [];
    ordered.push(point);
  }
  for (const mark of marks.sort((a, b) => a.ccc - b.ccc)) ordered.push(mark.point);

  const composed: number[] = [];
  let starterIndex = -1;
  let previousClass = 0;
  for (const point of ordered) {
    const ccc = propertyAt(combiningClasses, point);
    const starter = composed[starterIndex];
    if (starter !== undefined && (previousClass === 0 || previousClass < ccc)) {
      const pair = compose(starter, point);
      if (pair !== undefined) {
        composed[starterIndex] = pair;
        continue;
      }
    }
    if (ccc === 0) starterIndex = composed.length;
    previousClass = ccc;
    composed.push(point);
  }
  return composed.map((point) => String.fromCodePoint(point)).join('');
}

readDecompositions();
const mappings = decodeRanges(mappingData);
const properties = decodeRanges(propertyData);
const replacements = replacementData.split('\0');

function mapDomain(input: string): string | undefined {
  let mapped = '';
  for (const char of input) {
    const point = char.codePointAt(0) ?? 0;
    const action = propertyAt(mappings, point);
    if (action === 0) return undefined;
    if (action === 1) mapped += char;
    else if (action & 1) {
      // The table stores single-code-point mappings as signed deltas.
      const offset = (action - 3) >>> 1;
      const delta = offset & 1 ? -(offset + 1) / 2 : offset / 2;
      mapped += String.fromCodePoint(point + delta);
    } else if (action >= 4) {
      const replacement = replacements[(action - 4) >>> 1];
      if (replacement === undefined) return undefined;
      mapped += replacement;
    }
  }
  return normalizeNfc(mapped);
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
  let preceding = 0;
  let last = 0;
  for (const flag of flags) {
    const direction = flag & bidiMask;
    if (direction === bidi.nonspacingMark) continue;
    preceding |= last;
    last = 1 << direction;
  }
  const directions = preceding | last;
  const rtl = 1 << bidi.rtl;
  const an = 1 << bidi.arabicNumber;
  const en = 1 << bidi.europeanNumber;
  const other = 1 << bidi.other;

  // Match Ada's URL label check. An RTL or Arabic-number character only
  // triggers bidi validation within its own label. For LTR-leading labels,
  // Ada tests the prefix before the last character whose bidi class is not NSM.
  if (!(directions & (rtl | an))) return true;
  if (((flags[0] ?? 0) & bidiMask) === bidi.ltr) {
    return !(preceding & (rtl | an | other));
  }
  return (
    !(directions & (1 | other)) &&
    (directions & (an | en)) !== (an | en) &&
    Boolean(last & (rtl | an | en))
  );
}

/** Nontransitional UTS #46 for HTTP(S) hosts, with ContextJ and URL bidi checks. */
export function domainToAscii(input: string): string | undefined {
  const domain = mapDomain(input);
  if (!domain) return undefined;

  const asciiLabels = [];
  for (const label of domain.split('.')) {
    const encoded = label.startsWith('xn--');
    if (encoded && nonAscii.test(label)) return undefined;
    const unicode = encoded ? decodeLabel(label.slice(4)) : label;
    if (unicode === undefined) return undefined;
    if (
      encoded &&
      (!nonAscii.test(unicode) ||
        unicode.includes('.') ||
        normalizeNfc(unicode) !== unicode ||
        unicode.startsWith('xn--') ||
        encodeLabel(unicode) !== label)
    )
      return undefined;

    const points = Array.from(unicode, (char) => char.codePointAt(0) ?? 0);
    if (encoded && points.some((point) => propertyAt(mappings, point) !== 1)) return undefined;
    const flags = points.map((point) => propertyAt(properties, point));
    if ((flags[0] ?? 0) & mark || !validJoiners(points, flags) || !validBidi(flags)) {
      return undefined;
    }
    asciiLabels.push(!encoded && nonAscii.test(label) ? encodeLabel(label) : label);
  }
  return asciiLabels.join('.');
}
