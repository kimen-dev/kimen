import { absoluteHttpDestination, escapeNavigationTail } from '../../utils/url-scheme';

import type { KiConversationHistoryItem } from './ki-conversation-list.data';

export function conversationHref(
  item: KiConversationHistoryItem,
  hostItems: boolean,
): string | undefined {
  if (!hostItems || typeof item.href !== 'string' || /[\p{Cc}]/u.test(item.href)) return;
  const href = item.href.trim();
  if (!href) return;
  const hasScheme = /^[A-Za-z][A-Za-z\d+.-]*:/u.test(href);
  if (hasScheme) return absoluteHttpDestination(href);
  return /^\/\/|\\/u.test(href) ? undefined : escapeNavigationTail(href);
}
