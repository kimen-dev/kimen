import { offendingScheme } from '#kimen-shared/url-scheme';
import { createContext } from 'react';

import { plainText } from './ai-content.js';
import type { KiSourceProps } from './generated/ki-source.js';

export const SourceNumber = createContext<number | undefined>(undefined);

interface NativeSourceFields {
  title: string;
  snippet?: string | undefined;
  destination?: string;
  domain?: string;
}

function validIPv6(address: string): boolean {
  const ranges = address.split('::');
  if (ranges.length > 2) return false;
  const hextets = ranges.filter(Boolean).flatMap((range) => range.split(':'));
  const tail = hextets.at(-1);
  let length = hextets.length;
  if (tail?.includes('.')) {
    const octets = tail.split('.');
    if (
      !address.endsWith(tail) ||
      octets.length !== 4 ||
      !octets.every((octet) => /^(?:0|[1-9]\d{0,2})$/u.test(octet) && Number(octet) < 256)
    )
      return false;
    hextets.pop();
    length += 1;
  }
  return (
    hextets.every((hextet) => /^[\da-f]{1,4}$/iu.test(hextet)) &&
    (ranges.length === 2 ? length < 8 : length === 8)
  );
}

function httpHostname(destination: string): string | undefined {
  // Read only the authority. React Native's URL polyfill can treat @ in the
  // pathname as user information and does not validate the port.
  const authority = /^https?:\/\/([^/?#]+)/iu.exec(destination)?.[1];
  if (!authority || /[\p{Cc}\p{White_Space}]/u.test(authority)) return undefined;
  const hostAndPort = authority.slice(authority.lastIndexOf('@') + 1);
  const match = /^(?:\[([\da-f:.]+)\]|([^:[\]]+))(?::(\d*))?$/iu.exec(hostAndPort);
  if (!match) return undefined;
  const [, address, name, port] = match;
  if (port !== undefined && Number(port) > 65535) return undefined;
  if (address !== undefined) return validIPv6(address) ? `[${address.toLowerCase()}]` : undefined;
  if (name === undefined) return undefined;
  try {
    const hostname = decodeURIComponent(name).toLowerCase();
    if (/[\p{Cc}\p{White_Space}#%/:<>?@[\\\]^|]/u.test(hostname)) return undefined;
    return hostname;
  } catch {
    return undefined;
  }
}

export function sourceFields({
  sourceTitle,
  children,
  href,
  snippet,
}: KiSourceProps): NativeSourceFields | undefined {
  const authoredTitle = sourceTitle?.trim() ?? '';
  const title = authoredTitle === '' ? plainText(children).trim() : authoredTitle;
  if (!title) return undefined;
  if (href === undefined) return snippet ? { title, snippet } : undefined;
  const destination = href.trim();
  if (
    !destination ||
    offendingScheme(destination) ||
    destination.startsWith('//') ||
    destination.includes('\\')
  ) {
    return undefined;
  }

  if (/^[a-z][a-z0-9+.-]*:/iu.test(destination)) {
    const domain = httpHostname(destination);
    return domain ? { title, snippet, destination, domain } : undefined;
  }

  return { title, snippet, destination };
}
