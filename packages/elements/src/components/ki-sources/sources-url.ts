import { offendingScheme } from '../../utils/url-scheme';

interface SourceDestination {
  href: string;
  domain: string;
}

export function readSourceUrl(href: string, base: string): SourceDestination | undefined {
  if (!href.trim() || offendingScheme(href)) {
    return undefined;
  }
  const url = URL.parse(href, base);
  if (url?.hostname && (url.protocol === 'https:' || url.protocol === 'http:')) {
    return { href: url.href, domain: url.hostname };
  }
  return undefined;
}
