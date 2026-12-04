export function cleanUrlInput(value: string): string {
  return value.replaceAll(
    /^(?:(?![\u007f-\u009f])[\p{Cc} ])+|(?:(?![\u007f-\u009f])[\p{Cc} ])+$|[\t\r\n]/gu,
    '',
  );
}

/** Decide whether a destination has a usable HTTP(S) authority on either platform. */
export function hasHttpDestination(value: string): boolean {
  const [, host, port] =
    /^https?:\/\/(?:[^/?#\s]*@)?(\[[\da-f:.]+\]|[^/?#:@[\]\s]+)(?::(\d*))?(?=[/?#]|$)/i.exec(
      value,
    ) ?? [];
  if (!host || /[\p{Cc} \\]/u.test(value) || !validHttpPort(+(port ?? ''))) return false;
  if (host.startsWith('[')) return ipv6Ranges(host.slice(1, -1)) !== undefined;
  try {
    const domain = decodeURIComponent(host)
      .normalize('NFKC')
      .replaceAll(/[。．｡]/gu, '.')
      .toLowerCase();
    return (
      !!domain &&
      !domain.split('.').some((label) => forbiddenHost.test(label)) &&
      parseIpv4OrDomain(domain) !== undefined
    );
  } catch {
    return false;
  }
}

function validHttpPort(port: number): boolean {
  return port <= 65535;
}

/** Parse and serialize a source so display and navigation use the same host. */
export function parseHttpSource(
  input: string,
): { destination: string; domain: string } | undefined {
  // The scheme uses ASCII case matching. Only the hostname uses Unicode mapping.
  const match =
    /^(https?):[/\\]*(?:([^:/\\?#]*)(?::([^/\\?#]*))?@)?(?:\[([\da-f:.]+)\]|([^/\\?#:@[\]]+))(?::(\d*))?([/\\][^?#]*)?(\?[^#]*)?(#.*)?$/is.exec(
      input,
    );
  if (!match) return undefined;
  const [
    ,
    scheme = '',
    username = '',
    password = '',
    address,
    name,
    portText,
    path = '',
    query = '',
    fragment = '',
  ] = match;
  const port = +(portText ?? '');
  if (!validHttpPort(port)) return undefined;
  const domain = address === undefined ? domainHostname(name ?? '') : ipv6Hostname(address);
  if (!domain) return undefined;
  const protocol = scheme.toLowerCase();
  const suffix = portText && port !== (protocol === 'https' ? 443 : 80) ? `:${String(port)}` : '';
  try {
    const credentials =
      escapeCredentials(username) + (password ? ':' + escapeCredentials(password) : '');
    const tail =
      serializePath(path) +
      query.replaceAll(/[\p{Cc}\P{ASCII} "'<>]/gu, (char) =>
        char === "'" ? '%27' : encodeURIComponent(char),
      ) +
      fragment.replaceAll(/[\p{Cc}\P{ASCII} "<>`]/gu, encodeURIComponent);
    return {
      destination: `${protocol}://${credentials ? credentials + '@' : ''}${domain}${suffix}${tail}`,
      domain,
    };
  } catch {
    // An isolated UTF-16 surrogate cannot be serialized by encodeURIComponent.
    return undefined;
  }
}

function escapeCredentials(value: string): string {
  return value.replaceAll(/[\p{Cc}\P{ASCII} ":;<=>?@[\]^`{|}]/gu, encodeURIComponent);
}

function serializePath(path: string): string {
  const segments = path.slice(1).split(/[/\\]/u);
  const output: string[] = [];
  for (const [index, segment] of segments.entries()) {
    const dots = segment.replaceAll(/%2e/giu, '.');
    if (dots === '..') output.pop();
    if (dots !== '.' && dots !== '..') output.push(segment);
    else if (index === segments.length - 1) output.push('');
  }
  return ('/' + output.join('/')).replaceAll(/[\p{Cc}\P{ASCII} "<>^`{}]/gu, encodeURIComponent);
}

function ipv4Number(part: string): number | undefined {
  if (/^0x[\da-f]*$/u.test(part)) return Number.parseInt(part.slice(2) || '0', 16);
  if (/^0[0-7]*$/u.test(part)) return Number.parseInt(part, 8);
  if (/^[1-9]\d*$/u.test(part)) return Number(part);
  return undefined;
}

function parseIpv4OrDomain(domain: string): string | number | undefined {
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
  return address;
}

function ipv4OrDomain(domain: string): string | undefined {
  const parsed = parseIpv4OrDomain(domain);
  return typeof parsed === 'number'
    ? [24, 16, 8, 0].map((shift) => (parsed >>> shift) & 255).join('.')
    : parsed;
}

function ipv6Ranges(address: string): { ranges: string[]; parts: string[] } | undefined {
  if (address.includes('.')) {
    const lastColon = address.lastIndexOf(':');
    const octets = address.slice(lastColon + 1).split('.');
    if (
      lastColon < 0 ||
      octets.length !== 4 ||
      octets.some((part) => !/^(?:0|[1-9]\d{0,2})$/u.test(part) || +part > 255)
    ) {
      return undefined;
    }
    const tail = octets.reduce((value, part) => value * 256 + Number(part), 0);
    address = `${address.slice(0, lastColon + 1)}${(tail >>> 16).toString(16)}:${(tail & 65535).toString(16)}`;
  }
  const ranges = address.split('::');
  if (ranges.length > 2) return undefined;
  const parts = ranges.flatMap((range) => (range ? range.split(':') : []));
  if (parts.some((part) => !/^[\da-f]{1,4}$/iu.test(part))) return undefined;
  if (ranges.length === 2 ? parts.length >= 8 : parts.length !== 8) return undefined;
  return { ranges, parts };
}

export function ipv6Hostname(address: string): string | undefined {
  const parsed = ipv6Ranges(address);
  if (!parsed) return undefined;
  const { ranges, parts } = parsed;
  const pieces = parts.map((part) => Number.parseInt(part, 16).toString(16));
  if (ranges.length === 2) {
    pieces.splice(
      ranges[0] ? ranges[0].split(':').length : 0,
      0,
      ...Array<string>(8 - pieces.length).fill('0'),
    );
  }

  // Compress the first longest run of two or more zero pieces.
  const expanded = ':' + pieces.join(':');
  const run = expanded.match(/:0(?::0)+(?=:|$)/gu)?.sort((a, b) => b.length - a.length)[0];
  const start = run ? expanded.indexOf(run) : 0;
  return `[${run ? expanded.slice(1, start) + '::' + expanded.slice(start + run.length + 1) : expanded.slice(1)}]`;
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

const forbiddenHost = /[\p{Cc} #%./:<>?@[\\\]^|]/u;

// In the Hebrew and Arabic blocks, letters have bidi classes R and AL.
const rtlLetter = /(?=[\u0590-\u06ff])\p{L}/u;
const rtlBlock = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;
const arabicNumber = /[\u0660-\u0669]/u;
const europeanNumber = /[\d\u06f0-\u06f9]/u;

function validInternationalLabel(label: string): boolean {
  if (
    /^\p{M}|[^\p{ASCII}\p{L}\p{M}\p{Nd}\p{S}]|[\p{Default_Ignorable_Code_Point}\u2ff0-\u2fff\u31ef\ufffc\ufffd]/u.test(
      label,
    )
  )
    return false;
  if (!rtlBlock.test(label)) return true;

  const last = label.replaceAll(/\p{M}+$/gu, '').slice(-1);
  return (
    rtlLetter.test(label.charAt(0)) &&
    (rtlLetter.test(last) || arabicNumber.test(last) || europeanNumber.test(last)) &&
    !(arabicNumber.test(label) && europeanNumber.test(label)) &&
    !/[^\u0590-\u06ff\d-]/u.test(label)
  );
}

function normalizeLabel(label: string): string | undefined {
  // These ranges need case-fold mappings beyond NFKC and lowercase.
  if (/[\u0345\u03f2\u13a0-\u13ff\u1f80-\u1ffc\uab70-\uabbf\u{1d6d3}-\u{1d7bb}]/u.test(label)) {
    return undefined;
  }
  return label
    .replaceAll(/[\u00ad\u115f\u1160\u200b\u2060\u3164\ufeff\uffa0]|\u034f|[\ufe00-\ufe0f]/gu, '')
    .normalize('NFKC')
    .replaceAll(/[Σᲀ-ᲈ]/gu, (char) => char.toUpperCase().toLowerCase())
    .toLowerCase()
    .normalize('NFC');
}

export function domainHostname(host: string): string | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(host);
  } catch {
    return undefined;
  }
  const labels = [];
  // Only the four WHATWG separators may divide labels.
  for (const raw of decoded.split(/[.。．｡]/u)) {
    let label = normalizeLabel(raw);
    if (label === undefined || forbiddenHost.test(label)) return undefined;
    const international = /\P{ASCII}/u.test(label);
    if (label.startsWith('xn--')) {
      if (international) return undefined;
      const unicode = decodeLabel(label.slice(4));
      if (
        !unicode ||
        !validInternationalLabel(unicode) ||
        unicode !== normalizeLabel(unicode) ||
        encodeLabel(unicode) !== label
      )
        return undefined;
    } else if (international) {
      if (!validInternationalLabel(label)) return undefined;
      label = encodeLabel(label);
    }
    labels.push(label);
  }
  return ipv4OrDomain(labels.join('.'));
}
