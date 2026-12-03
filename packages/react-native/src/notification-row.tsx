import '#kimen-glyph/bot';
import { Platform, Text, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiNotificationItem } from './generated/ki-notification-center.js';
import { useComponentTheme } from './theme-context.js';

interface NotificationRowProps {
  item: KiNotificationItem;
  unread: boolean;
  unreadLabel: (label: string) => string;
  onActivate?: (() => void) | undefined;
  onAction?: ((value: string) => void) | undefined;
}

export function NotificationRow({
  item,
  unread,
  unreadLabel,
  onActivate,
  onAction,
}: NotificationRowProps) {
  const { tokens } = useComponentTheme('ki-notification-center');
  const name = [item.actor, item.title, item.body, item.time].filter(Boolean).join(' ');
  const label = unread ? unreadLabel(name) : name;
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
  if (!onActivate) {
    return (
      <View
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
  const actions = item.actions?.map((action, index) => ({
    ...action,
    name: `kimen.action.${String(index)}`,
  }));
  return (
    <View>
      <CompositeAction
        label={label}
        onActivate={onActivate}
        accessibilityActions={actions?.map(({ name, label }) => ({ name, label }))}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'activate') {
            onActivate();
            return;
          }
          const action = actions?.find(({ name }) => name === actionName);
          if (action) onAction?.(action.id);
        }}
        paint={{
          fill: tokens['ki-notification-center-panel-bg'],
          ink: text.color,
          pressedFill: tokens['ki-surface-s3'],
          pressedOverlay: null,
        }}
        style={{ justifyContent: 'flex-start' }}
      >
        {() => body}
      </CompositeAction>
      {!!actions?.length && (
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
                onAction?.(id);
              }}
              paint={{ fill: tokens['ki-notification-center-panel-bg'], ink: text.color }}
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
