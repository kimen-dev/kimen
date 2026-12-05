import { absoluteHttpUrl } from './url-scheme.js';
import { domainHostname, ipv6Hostname } from '../components/ki-sources/sources-hostname.js';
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
  const hostAndPort = authority.slice(authority.lastIndexOf('@') + 1);
  const host = /^(\[[\da-f:.]+\]|[^:[\]]+)(?::(\d*))?$/iu.exec(hostAndPort);
  const name = host?.[1];
  if (!name) return null;
  const hostname = name.startsWith('[') ? ipv6Hostname(name.slice(1, -1)) : domainHostname(name);
  if (!hostname) return null;
  const protocol = scheme.toLowerCase();
  const port = Number(host[2] ?? '');
  if (port > 65_535) return null;
  const suffix = host[2] && port !== (protocol === 'https' ? 443 : 80) ? `:${String(port)}` : '';
  return `${protocol}://${hostname}${suffix}`;
}
