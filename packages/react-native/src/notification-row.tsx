import '#kimen-glyph/bot';
import { Platform, Text, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import type { KiNotificationItem } from './generated/ki-notification-center.js';
import { KiAvatar } from './ki-avatar.js';
import { KiFeatureIcon } from './ki-feature-icon.js';
import { KiIcon } from './ki-icon.js';
import { notificationButton, notificationButtonText } from './notification-button.js';
import { useComponentTheme } from './theme-context.js';

interface NotificationRowProps {
  testID?: string | undefined;
  item: KiNotificationItem;
  unread: boolean;
  unreadLabel: string;
}

function notificationContent(
  { item, unread, unreadLabel }: NotificationRowProps,
  { tokens, typography, increasedContrast, boldText }: ReturnType<typeof useComponentTheme>,
) {
  const name = [item.actor, item.title, item.body, item.time].filter(Boolean).join(' ');
  const label = unread ? unreadLabel.replaceAll('{title}', () => name) : name;
  const supporting = increasedContrast
    ? tokens['ki-contrast-more-text-supporting']
    : tokens['ki-text-med-em'];
  const text = { ...typography['body-1'], color: supporting };
  const title = {
    ...text,
    color: unread ? tokens['ki-notification-center-panel-fg'] : supporting,
    fontWeight: boldText
      ? tokens['ki-typography-weight-body-bold']
      : tokens['ki-typography-weight-body-semibold'],
  };
  const body = (
    <>
      {item.actor ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <KiAvatar size="sm" initials={item.actor} />
        </View>
      ) : (
        <KiFeatureIcon size="sm" tone="neutral">
          <KiIcon name={item.icon ?? 'bot'} />
        </KiFeatureIcon>
      )}
      <View style={{ flex: 1, gap: tokens['ki-layout-spacing-xs'] }}>
        <Text style={title}>{item.title}</Text>
        {!!item.body && <Text style={text}>{item.body}</Text>}
        {!!item.time && (
          <Text style={{ ...typography['caption-1'], color: supporting }}>{item.time}</Text>
        )}
      </View>
      {unread && (
        <View
          importantForAccessibility="no"
          style={{
            backgroundColor: tokens['ki-notification-center-unread-mark'],
            marginBlockStart: tokens['ki-layout-spacing-xs'],
            width: tokens['ki-layout-spacing-md'],
            height: tokens['ki-layout-spacing-md'],
            borderRadius: tokens['ki-corner-activity-mark'],
          }}
        />
      )}
    </>
  );
  return { label, body };
}

export function NotificationRow(props: NotificationRowProps) {
  const theme = useComponentTheme('ki-notification-center');
  const { tokens } = theme;
  const { label, body } = notificationContent(props, theme);
  return (
    <View
      testID={props.testID}
      accessible={Platform.OS !== 'android'}
      importantForAccessibility="yes"
      focusable={false}
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: tokens['ki-layout-spacing-xl'],
      }}
    >
      {body}
    </View>
  );
}

export function NotificationActionRow({
  onActivate,
  onAction,
  ...props
}: NotificationRowProps & {
  onActivate: () => void;
  onAction: (value: string) => void;
}) {
  const theme = useComponentTheme('ki-notification-center', 'ki-button');
  const { tokens, boldText, reducedMotion } = theme;
  const { label, body } = notificationContent(props, theme);
  const { item } = props;
  const actions = item.actions ?? [];
  const nativeActions = actions.map(({ label }, index) => ({
    name: `kimen.action.${String(index)}`,
    label,
  }));
  const paint = {
    fill: tokens['ki-notification-center-panel-bg'],
    ink: tokens['ki-notification-center-panel-fg'],
  };
  return (
    <View>
      <CompositeAction
        label={label}
        onActivate={onActivate}
        accessibilityActions={nativeActions}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'activate') {
            onActivate();
            return;
          }
          const action = actions[nativeActions.findIndex(({ name }) => name === actionName)];
          if (action) onAction(action.id);
        }}
        paint={{
          ...paint,
          pressedFill: tokens['ki-surface-s3'],
          pressedOverlay: null,
        }}
        radius={tokens['ki-menu-layout-row-radius']}
        style={{
          justifyContent: 'flex-start',
          alignItems: 'flex-start',
          gap: tokens['ki-layout-spacing-xl'],
        }}
      >
        {() => body}
      </CompositeAction>
      {actions.length > 0 && (
        <View
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-layout-spacing-xs'] }}
        >
          {actions.map(({ id, label }) => (
            <CompositeAction
              key={id}
              label={label}
              screenReaderHidden
              onActivate={() => {
                onAction(id);
              }}
              {...notificationButton(tokens, 'secondary', false, false, reducedMotion)}
            >
              {(ink) => <Text style={notificationButtonText(tokens, boldText, ink)}>{label}</Text>}
            </CompositeAction>
          ))}
        </View>
      )}
    </View>
  );
}
