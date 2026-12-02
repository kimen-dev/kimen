/** Portable HTTP host parsing for platforms without a WHATWG URL implementation. */
export function httpHostname(href: string): string | undefined {
  const authority = /^https?:\/{2,}([^/?#]+)/iu.exec(href.replaceAll(/[\t\r\n]/gu, ''))?.[1];
  if (!authority) return undefined;
  const hostAndPort = authority.slice(authority.lastIndexOf('@') + 1);
  const match = /^(?:\[([\da-f:.]+)\]|([^:[\]]+))(?::(\d*))?$/iu.exec(hostAndPort);
  if (!match) return undefined;
  const [, address, name, port] = match;
  if (port !== undefined && Number(port) > 65535) return undefined;
  return address === undefined ? domainHostname(name ?? '') : ipv6Hostname(address);
}

function ipv4Number(part: string): number | undefined {
  if (/^0x[\da-f]*$/u.test(part)) return Number.parseInt(part.slice(2) || '0', 16);
  if (/^0[0-7]*$/u.test(part)) return Number.parseInt(part, 8);
  if (/^[1-9]\d*$/u.test(part)) return Number(part);
  return undefined;
}

function ipv4OrDomain(domain: string): string | undefined {
  const parts = domain.split('.');
  if (parts.length > 1 && parts.at(-1) === '') parts.pop();
  const last = parts.at(-1) ?? '';
  const end = ipv4Number(last);
  // Only hosts that end in a number enter the WHATWG IPv4 parser.
  if (end === undefined && !/^\d+$/u.test(last)) return domain;
  if (parts.length > 4 || end === undefined || end >= 256 ** (5 - parts.length)) {
    return undefined;
  }
  let address = end;
  for (const [index, part] of parts.slice(0, -1).entries()) {
    const number = ipv4Number(part);
    if (number === undefined || number > 255) return undefined;
    address += number * 256 ** (3 - index);
  }
  return [24, 16, 8, 0].map((shift) => (address >>> shift) & 255).join('.');
}

function ipv6Hostname(address: string): string | undefined {
  const ranges = address.split('::');
  if (ranges.length > 2) return undefined;
  const parts = ranges.flatMap((range) => (range ? range.split(':') : []));
  const tail = parts.at(-1);
  if (tail?.includes('.')) {
    const octets = tail
      .split('.')
      .map((part) => (/^(?:0|[1-9]\d{0,2})$/u.test(part) ? +part : 256));
    const [a, b, c, d] = octets;
    if (
      !address.includes(':') ||
      !address.endsWith(tail) ||
      octets.length !== 4 ||
      a === undefined ||
      b === undefined ||
      c === undefined ||
      d === undefined ||
      octets.some((value) => value > 255)
    )
      return undefined;
    parts.splice(-1, 1, (a * 256 + b).toString(16), (c * 256 + d).toString(16));
  }
  if (parts.some((part) => !/^[\da-f]{1,4}$/iu.test(part))) return undefined;
  const values = parts.map((part) => Number.parseInt(part, 16));
  if (ranges.length === 2) {
    if (values.length >= 8) return undefined;
    const left = ranges[0] ? ranges[0].split(':').length : 0;
    values.splice(left, 0, ...Array<number>(8 - values.length).fill(0));
  } else if (values.length !== 8) {
    return undefined;
  }

  // Compress the first longest run of two or more zero pieces.
  let start = 0;
  let length = 1;
  let run = 0;
  for (const [index, value] of values.entries()) {
    run = value === 0 ? run + 1 : 0;
    if (run > length) {
      start = index + 1 - run;
      length = run;
    }
  }
  const pieces = values.map((value) => value.toString(16));
  return length > 1
    ? `[${pieces.slice(0, start).join(':')}::${pieces.slice(start + length).join(':')}]`
    : `[${pieces.join(':')}]`;
}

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

const ascii = /^\p{ASCII}*$/u;

function validInternationalLabel(label: string): boolean {
  return /^[\p{L}\p{M}\p{Nd}-]+$/u.test(label) && !/^\p{M}/u.test(label);
}

function normalizeDomain(domain: string): string {
  return domain
    .replaceAll(/[。．｡]/gu, '.')
    .replaceAll(/[０-９Ａ-Ｚａ-ｚ－]/gu, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
    .replaceAll(/\P{ASCII}/gu, (char) => char.toLowerCase())
    .toLowerCase()
    .normalize('NFC');
}

function domainHostname(host: string): string | undefined {
  let domain: string;
  try {
    domain = normalizeDomain(decodeURIComponent(host));
  } catch {
    return undefined;
  }
  if (!domain || /[\p{Cc} #%/:<>?@[\\\]^|]/u.test(domain)) return undefined;
  const labels = [];
  for (const label of domain.split('.')) {
    if (label.startsWith('xn--')) {
      const unicode = decodeLabel(label.slice(4));
      if (
        !unicode ||
        ascii.test(unicode) ||
        !validInternationalLabel(unicode) ||
        unicode !== normalizeDomain(unicode) ||
        encodeLabel(unicode) !== label
      )
        return undefined;
      labels.push(label);
    } else if (ascii.test(label)) {
      labels.push(label);
    } else {
      if (!validInternationalLabel(label)) return undefined;
      labels.push(encodeLabel(label));
    }
  }
  return ipv4OrDomain(labels.join('.'));
}
