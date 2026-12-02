interface ReadableNotification {
  id: string;
  read: boolean;
}

export function isNotificationUnread(
  item: ReadableNotification,
  readIds: ReadonlySet<string>,
): boolean {
  return !item.read && !readIds.has(item.id);
}

export function reconcileNotificationReadState(
  items: readonly ReadableNotification[],
  readIds: Set<string>,
): Set<string> {
  const remaining = new Set(
    items.filter((item) => !item.read && readIds.has(item.id)).map((item) => item.id),
  );
  return remaining.size === readIds.size ? readIds : remaining;
}
