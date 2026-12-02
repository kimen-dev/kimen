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
    if (!/^https?:\/\/[^/?#]/iu.test(destination)) return undefined;
    try {
      const match = /^https?:/iu.exec(destination);
      const url = new URL(
        match ? match[0].toLowerCase() + destination.slice(match[0].length) : destination,
      );
      return url.hostname ? { title, snippet, destination, domain: url.hostname } : undefined;
    } catch {
      return undefined;
    }
  }

  return { title, snippet, destination };
}
