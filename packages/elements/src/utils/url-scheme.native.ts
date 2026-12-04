import { absoluteHttpUrl } from './url-scheme.js';
export {
  artifactPreviewUrl,
  MARKDOWN_ORIGINS_ATTRIBUTE,
  offendingScheme,
  RICH_TEXT_ORIGINS_ATTRIBUTE,
} from './url-scheme.js';

/** Read an origin without relying on React Native to separate the authority. */
export function absoluteHttpOrigin(value: string): string | null {
  const input = absoluteHttpUrl(value)?.href;
  if (!input) return null;
  // HTTP treats a backslash like a slash. Discard the path, query and fragment
  // before parsing the authority: React Native's URL.origin can include them.
  const match = /^(https?):[/\\]+([^/\\?#]+)/iu.exec(input);
  const scheme = match?.[1];
  const authority = match?.[2];
  if (!scheme || !authority) return null;
  const hostAndPort = authority.slice(authority.lastIndexOf('@') + 1).toLowerCase();
  const host = /^(\[[\da-f:.]+\]|[^:[\]]+)(?::(\d*))?$/u.exec(hostAndPort);
  const hostname = host?.[1];
  if (!hostname) return null;
  const protocol = scheme.toLowerCase();
  const port = Number(host[2] ?? '');
  if (port > 65_535) return null;
  const suffix = host[2] && port !== (protocol === 'https' ? 443 : 80) ? `:${String(port)}` : '';
  try {
    // Let a standards-compliant implementation canonicalize IDN and IP
    // addresses. The native implementation receives a normalized authority
    // followed by a slash, with neither credentials nor a query to misread.
    return new URL(`${protocol}://${hostname}${suffix}/`).origin || null;
  } catch {
    return null;
  }
}
