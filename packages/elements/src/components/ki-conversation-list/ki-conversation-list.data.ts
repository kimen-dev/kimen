import { absoluteHttpOrigin, offendingScheme } from '../../utils/url-scheme';

export interface KiConversationHistoryItem {
  id: string;
  title: string;
  updated: string | number;
  pinned?: boolean;
  running?: boolean;
  /** Optional destination. The component uses it only on typed host items. */
  href?: string;
  /** Plain text, such as a date and author already formatted by the host. */
  metadata?: string;
}

interface Group {
  key: string;
  month?: string;
  items: KiConversationHistoryItem[];
}

function isItem(value: unknown): value is KiConversationHistoryItem {
  return (
    !!value &&
    typeof value === 'object' &&
    'id' in value &&
    typeof value.id === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'updated' in value &&
    (typeof value.updated === 'number' || typeof value.updated === 'string')
  );
}

function olderGroupLabel(date: Date, locale: string | undefined): string {
  const options = { month: 'long', year: 'numeric' } as const;
  try {
    return date.toLocaleDateString(locale, options);
  } catch {
    return date.toLocaleDateString(undefined, options);
  }
}

export function groupConversations(
  items: readonly unknown[],
  query: string,
  now: Date,
  locale: string | undefined,
): Group[] {
  const day = (offset: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset).getTime();
  const today = day(0);
  const yesterday = day(1);
  const week = day(7);
  const groups = new Map<string, Group>(
    ['pinned', 'today', 'yesterday', 'recent'].map((key) => [key, { key, items: [] }]),
  );
  const search = query.trim().toLocaleLowerCase();
  const sorted = items
    .filter(isItem)
    .map((item) => ({ item, date: new Date(item.updated) }))
    .filter(
      ({ date, item }) =>
        Number.isFinite(date.getTime()) && item.title.toLocaleLowerCase().includes(search),
    )
    .sort((a, b) => b.date.getTime() - a.date.getTime());
  const seen = new Set<string>();
  for (const { item, date } of sorted) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const stamp = date.getTime();
    const key = item.pinned
      ? 'pinned'
      : stamp >= today
        ? 'today'
        : stamp >= yesterday
          ? 'yesterday'
          : stamp >= week
            ? 'recent'
            : `${String(date.getFullYear())}-${String(date.getMonth())}`;
    const group = groups.get(key);
    if (group) group.items.push(item);
    else
      groups.set(key, {
        key,
        month: olderGroupLabel(date, locale),
        items: [item],
      });
  }
  return [...groups.values()].filter((group) => group.items.length > 0);
}

export function isCurrentConversation(
  item: KiConversationHistoryItem,
  current: string | undefined,
): boolean {
  return item.id === current;
}

export function conversationHref(
  item: KiConversationHistoryItem,
  hostItems: boolean,
): string | undefined {
  if (!hostItems || typeof item.href !== 'string') return undefined;
  const href = item.href.trim();
  if (!href || href.startsWith('//') || href.includes('\\') || /[\t\n\r]/u.test(href)) return;
  if (offendingScheme(href)) return;
  const scheme = /^https?:/iu.exec(href)?.[0];
  if (scheme && !absoluteHttpOrigin(scheme.toLowerCase() + href.slice(scheme.length))) return;
  return href;
}

export function conversationMetadata(item: KiConversationHistoryItem): string | undefined {
  return typeof item.metadata === 'string' ? item.metadata.trim() || undefined : undefined;
}

type ConversationRowAction =
  | { kind: 'rename'; id: string; draft: string }
  | { kind: 'pin'; id: string; pinned: boolean }
  | { kind: 'delete'; item: KiConversationHistoryItem };

export function conversationRowAction(
  value: string,
  item: KiConversationHistoryItem,
): ConversationRowAction | undefined {
  switch (value) {
    case 'rename':
      return { kind: 'rename', id: item.id, draft: item.title };
    case 'pin':
      return { kind: 'pin', id: item.id, pinned: !item.pinned };
    case 'delete':
      return { kind: 'delete', item };
    default:
      return undefined;
  }
}

export function conversationRename(
  item: KiConversationHistoryItem,
  draft: string | undefined,
): { id: string; title: string } | undefined {
  const title = draft?.trim();
  return title && title !== item.title ? { id: item.id, title } : undefined;
}

export function conversationDeleteFocus(ids: readonly string[], deleted: string): string[] {
  const index = ids.indexOf(deleted);
  return [...ids.slice(index + 1), ...ids.slice(0, index).reverse()];
}
