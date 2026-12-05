import {
  cleanUrlInput,
  domainHostname,
  ipv6Hostname,
} from '../components/ki-sources/sources-hostname.js';

type Authority = 'special' | 'file' | 'opaque';

function validAuthority(input: string, kind: Authority): boolean {
  const at = input.lastIndexOf('@');
  if (kind === 'file' && at !== -1) return false;
  const hostAndPort = input.slice(at + 1);
  if (kind === 'file' && /^[a-zA-Z][:|]$/u.test(hostAndPort)) return true;

  const authority = /^(?:\[([^\]]+)\]|([^:[\]]*))(?::([0-9]*))?$/u.exec(hostAndPort);
  if (!authority) return false;
  const [, address, host = '', port] = authority;
  if (port !== undefined && (kind === 'file' || Number(port) > 65_535)) return false;
  if (address !== undefined) return ipv6Hostname(address) !== undefined;
  if (!host) return kind !== 'special' && at === -1 && port === undefined;
  if (kind !== 'opaque') return Boolean(domainHostname(host));
  // The URL parser preserves an opaque host and rejects the forbidden host code points.
  return !host.includes('\0') && !/[ #/:<>?@[\\\]^|]/u.test(host);
}

/** Check whether the WHATWG URL parser can parse the input without a base URL. */
export function isAbsoluteUrl(value: string): boolean {
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):([\s\S]*)$/u.exec(cleanUrlInput(value));
  if (!match) return false;
  const [, protocol = '', tail = ''] = match;
  const scheme = protocol.toLowerCase();
  if (/^(?:https?|wss?|ftp)$/u.test(scheme)) {
    const authority = tail.replaceAll(/^[/\\]+/gu, '').split(/[/\\?#]/u, 1)[0] ?? '';
    return validAuthority(authority, 'special');
  }
  if (scheme === 'file') {
    return (
      !/^[/\\]{2}/u.test(tail) ||
      validAuthority(tail.slice(2).split(/[/\\?#]/u, 1)[0] ?? '', 'file')
    );
  }
  return (
    !tail.startsWith('//') || validAuthority(tail.slice(2).split(/[/?#]/u, 1)[0] ?? '', 'opaque')
  );
}
