import '#kimen-glyph/bot';
import { Platform, Text, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiNotificationItem } from './generated/ki-notification-center.js';
import { useComponentTheme } from './theme-context.js';

interface NotificationRowProps {
  testID?: string | undefined;
  item: KiNotificationItem;
  unread: boolean;
  unreadLabel: string;
}

function notificationContent(
  { item, unread, unreadLabel }: NotificationRowProps,
  tokens: ReturnType<typeof useComponentTheme>['tokens'],
) {
  const name = [item.actor, item.title, item.body, item.time].filter(Boolean).join(' ');
  const label = unread ? unreadLabel.replaceAll('{title}', () => name) : name;
  const text = {
    color: tokens['ki-notification-center-panel-fg'],
    fontFamily: tokens['ki-typography-family-body'],
    fontSize: tokens['ki-typography-size-body'],
  };
  const body = (
    <>
      {item.actor ? (
        <Text style={text}>{item.actor}</Text>
      ) : (
        <DecorativeGlyph
          name={item.icon ?? 'bot'}
          ink={text.color}
          size={tokens['ki-control-size-xs']}
          strokeWidth={tokens['ki-glyph-stroke-width']}
        />
      )}
      <View style={{ flex: 1, gap: tokens['ki-layout-spacing-xs'] }}>
        <Text style={{ ...text, fontWeight: tokens['ki-typography-weight-body-semibold'] }}>
          {item.title}
        </Text>
        {!!item.body && <Text style={text}>{item.body}</Text>}
        {!!item.time && <Text style={text}>{item.time}</Text>}
      </View>
      {unread && (
        <View
          importantForAccessibility="no"
          style={{
            backgroundColor: tokens['ki-notification-center-unread-mark'],
            width: tokens['ki-notification-marker-dot-size'],
            height: tokens['ki-notification-marker-dot-size'],
            borderRadius: tokens['ki-notification-marker-radius'],
          }}
        />
      )}
    </>
  );
  return { label, text, body };
}

export function NotificationRow(props: NotificationRowProps) {
  const { tokens } = useComponentTheme('ki-notification-center');
  const { label, body } = notificationContent(props, tokens);
  return (
    <View
      testID={props.testID}
      accessible={Platform.OS !== 'android'}
      importantForAccessibility="yes"
      focusable={false}
      accessibilityLabel={label}
      style={{ flexDirection: 'row', alignItems: 'center', gap: tokens['ki-layout-spacing-md'] }}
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
  const { tokens } = useComponentTheme('ki-notification-center');
  const { label, text, body } = notificationContent(props, tokens);
  const { item } = props;
  const actions = item.actions ?? [];
  const nativeActions = actions.map(({ label }, index) => ({
    name: `kimen.action.${String(index)}`,
    label,
  }));
  const paint = { fill: tokens['ki-notification-center-panel-bg'], ink: text.color };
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
        style={{ justifyContent: 'flex-start' }}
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
              paint={paint}
              style={{
                borderWidth: tokens['ki-control-border-width'],
                borderColor: text.color,
              }}
            >
              {() => <Text style={{ ...text, flexShrink: 1 }}>{label}</Text>}
            </CompositeAction>
          ))}
        </View>
      )}
    </View>
  );
}
