import { cleanUrlInput, parseHttpSource } from '#kimen-shared/sources-hostname';
import { createContext } from 'react';

import { plainText } from './ai-content.js';
import type { KiSourceProps } from './generated/ki-source.js';

interface NativeSourceFields {
  title: string;
  snippet?: string | undefined;
  destination?: string;
  domain?: string;
}

export const SourceEntry = createContext<
  { fields: NativeSourceFields; number: number } | undefined
>(undefined);

export function sourceFields({
  sourceTitle,
  children,
  href,
  snippet,
}: KiSourceProps): NativeSourceFields | undefined {
  let title = sourceTitle?.trim();
  if (!title?.length) title = plainText(children).trim();
  if (!title) return undefined;
  if (href === undefined) return snippet ? { title, snippet } : undefined;
  const destination = cleanUrlInput(href);
  if (!destination) return undefined;
  // A colon in the first segment requires a validated absolute HTTP(S) URL.
  if (/^[^/?#]*:/u.test(destination)) {
    const source = parseHttpSource(destination);
    return source ? { title, snippet, ...source } : undefined;
  }

  if (destination.startsWith('//') || destination.includes('\\')) return undefined;
  return { title, snippet, destination };
}
