import { decodeMarkdownText } from '#kimen-shared/ki-markdown-behavior';
import { absoluteHttpOrigin, offendingScheme } from '#kimen-shared/url-scheme';

export function markdownNativeUrl(
  source: string,
  origins: readonly string[] | undefined,
): string | undefined {
  const url = decodeMarkdownText(source).trim();
  if (!url || offendingScheme(url) || url.startsWith('//') || url.includes('\\')) return;
  if (!/^[^/?#]*:/u.test(url)) return origins === undefined ? url : undefined;
  // Check an unambiguous authority before asking the platform for its origin.
  const absolute = /^(https?):\/\/([a-z\d._-]+|\[[\da-f:.]+\])(?::(\d{1,5}))?(?=[/?#]|$)/iu.exec(
    url,
  );
  if (!absolute || /[\p{Cc}\s]/u.test(url)) return;
  const [, scheme = '', host = '', port = ''] = absolute;
  const protocol = scheme.toLowerCase();
  const customPort = port && Number(port) !== (protocol === 'https' ? 443 : 80);
  const authority = `${protocol}://${host.toLowerCase()}${customPort ? ':' + String(Number(port)) : ''}`;
  const origin = absoluteHttpOrigin(authority);
  if (!origin || (origins !== undefined && !origins.includes(origin))) return;
  return authority + url.slice(absolute[0].length);
}
