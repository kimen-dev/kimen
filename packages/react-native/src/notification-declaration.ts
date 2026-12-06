import { feedbackText } from './feedback-announcement.js';
import type {
  KiNotificationProps,
  resolveKiNotificationProps,
} from './generated/ki-notification.js';
import type { KiNotificationItem } from './generated/ki-notification-center.js';

export const notificationDeclarations = new WeakMap<
  object,
  (props: KiNotificationProps) => KiNotificationItem
>();

export function notificationDeclaration(
  props: ReturnType<typeof resolveKiNotificationProps>,
): KiNotificationItem {
  const { actionLabel, actor, children, group, heading, iconName, mention, read, time, value } =
    props;
  return {
    id: value,
    title: heading,
    read,
    actor,
    body: feedbackText(children),
    group,
    mention,
    time,
    ...(iconName ? { icon: iconName } : {}),
    actions: actionLabel ? [{ id: 'open', label: actionLabel }] : [],
  };
}
