export interface KiConversationHistoryItem {
  id: string;
  title: string;
  updated: string | number;
  pinned?: boolean;
  running?: boolean;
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
