import { domainToAscii } from './idna.js';

const forbiddenDomain = /[\p{Cc} #%/:<>?@[\\\]^|]/u;

export function cleanUrlInput(value: string): string {
  return value.replaceAll(
    /^(?:(?![\u007f-\u009f])[\p{Cc} ])+|(?:(?![\u007f-\u009f])[\p{Cc} ])+$|[\t\r\n]/gu,
    '',
  );
}

interface HttpSource {
  origin: string;
  domain: string;
  username: string;
  password: string;
  path: string;
  query: string;
  fragment: string;
}

/** Read the canonical origin and the authored parts of an HTTP(S) destination. */
export function readHttpSource(input: string): HttpSource | undefined {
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
  if (port > 65_535) return undefined;
  const domain = address === undefined ? domainHostname(name ?? '') : ipv6Hostname(address);
  if (!domain) return undefined;
  const protocol = scheme.toLowerCase();
  const suffix = portText && port !== (protocol === 'https' ? 443 : 80) ? `:${String(port)}` : '';
  return {
    origin: `${protocol}://${domain}${suffix}`,
    domain,
    username,
    password,
    path,
    query,
    fragment,
  };
}

/** Parse and serialize a source so display and navigation use the same host. */
export function parseHttpSource(
  input: string,
): { destination: string; domain: string } | undefined {
  const source = readHttpSource(input);
  if (!source) return undefined;
  const { origin, domain, username, password, path, query, fragment } = source;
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
      destination:
        (credentials ? origin.replaceAll('://', () => `://${credentials}@`) : origin) + tail,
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

export function ipv6Hostname(address: string): string | undefined {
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
  const pieces = parts.map((part) => Number.parseInt(part, 16).toString(16));
  if (ranges.length === 2) {
    if (pieces.length >= 8) return undefined;
    pieces.splice(
      ranges[0] ? ranges[0].split(':').length : 0,
      0,
      ...Array<string>(8 - pieces.length).fill('0'),
    );
  } else if (pieces.length !== 8) {
    return undefined;
  }

  // Compress the first longest run of two or more zero pieces.
  const expanded = ':' + pieces.join(':');
  const run = expanded.match(/:0(?::0)+(?=:|$)/gu)?.sort((a, b) => b.length - a.length)[0];
  const start = run ? expanded.indexOf(run) : 0;
  return `[${run ? expanded.slice(1, start) + '::' + expanded.slice(start + run.length + 1) : expanded.slice(1)}]`;
}

export function domainHostname(host: string): string | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(host);
  } catch {
    return undefined;
  }
  // WHATWG's non-strict domain parser keeps all ASCII labels, including A-labels.
  const ascii = /\P{ASCII}/u.test(decoded) ? domainToAscii(decoded) : decoded.toLowerCase();
  return ascii && !forbiddenDomain.test(ascii) ? ipv4OrDomain(ascii) : undefined;
}
