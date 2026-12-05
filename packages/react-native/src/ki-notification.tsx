import { canonicalGenUiViews } from './genui-registry.js';
import type { KiNotificationProps } from './generated/ki-notification.js';
import { resolveKiNotificationProps } from './generated/ki-notification.js';
import { resolveKiNotificationCenterProps } from './generated/ki-notification-center.js';
import { notificationDeclaration, notificationDeclarations } from './notification-declaration.js';
import { NotificationRow } from './notification-row.js';

export type { KiNotificationProps } from './generated/ki-notification.js';

const { unreadLabel } = resolveKiNotificationCenterProps({});

export function KiNotification(props: KiNotificationProps) {
  const resolved = resolveKiNotificationProps(props);
  const item = notificationDeclaration(resolved);
  if (!item.id || !item.title) return null;
  return (
    <NotificationRow
      item={item}
      unread={!item.read}
      unreadLabel={(title) => unreadLabel.replaceAll('{title}', () => title)}
    />
  );
}

canonicalGenUiViews.set(KiNotification, 'ki-notification');
notificationDeclarations.set(KiNotification, (props) =>
  notificationDeclaration(resolveKiNotificationProps(props)),
);
