import '#kimen-glyph/check-check';
import '#kimen-glyph/settings';

import { Text, View } from 'react-native';
import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type {
  KiNotificationCenterProps,
  KiNotificationItem,
} from './generated/ki-notification-center.js';
import {
  notificationButton,
  notificationButtonText,
  notificationFocus,
} from './notification-button.js';
import { NotificationActionRow } from './notification-row.js';
import type { OverlayOpenerRef } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

type Filter = NonNullable<KiNotificationCenterProps['filter']>;

interface NotificationFeedProps {
  entryFocus: OverlayOpenerRef;
  title: string;
  markAllLabel: string;
  settingsLabel: string;
  filterLabel: string;
  emptyLabel: string;
  unreadLabel: string;
  viewAllLabel: string;
  unreadCount: number;
  filter: Filter;
  filters: readonly (readonly [Filter, string])[];
  groups: ReadonlyMap<string, readonly KiNotificationItem[]>;
  isUnread: (item: KiNotificationItem) => boolean;
  onFilter: (filter: Filter) => void;
  onHeaderAction: (value: string) => void;
  onOpenItem: (item: KiNotificationItem) => void;
  onItemAction: (id: string, value: string) => void;
}

export function NotificationFeed({
  entryFocus,
  title,
  markAllLabel,
  settingsLabel,
  filterLabel,
  emptyLabel,
  unreadLabel,
  viewAllLabel,
  unreadCount,
  filter,
  filters,
  groups,
  isUnread,
  onFilter,
  onHeaderAction,
  onOpenItem,
  onItemAction,
}: NotificationFeedProps) {
  const { tokens, typography, boldText, increasedContrast, reducedMotion } = useComponentTheme(
    'ki-notification-center',
    'ki-button',
    'ki-icon-button',
    'ki-icon',
    'ki-segmented-control',
  );
  const ink = tokens['ki-notification-center-panel-fg'];
  const text = { ...typography['body-1'], color: ink };
  const supporting = increasedContrast
    ? tokens['ki-contrast-more-text-supporting']
    : tokens['ki-text-med-em'];
  const gap = tokens['ki-layout-spacing-md'];
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap, alignItems: 'center' } as const;
  function action(label: string, value: string, disabled = false) {
    return (
      <CompositeAction
        label={label}
        disabled={disabled}
        {...notificationButton(tokens, 'quaternary', disabled, value === 'settings', reducedMotion)}
        onActivate={() => {
          onHeaderAction(value);
        }}
      >
        {(color) => (
          <>
            {value !== 'view-all' && (
              <DecorativeGlyph
                name={value === 'settings' ? 'settings' : 'check-check'}
                ink={color}
                size={
                  tokens[value === 'settings' ? 'ki-icon-button-xs-icon-size' : 'ki-icon-size-sm']
                }
                strokeWidth={tokens['ki-glyph-stroke-width']}
              />
            )}
            {value !== 'settings' && (
              <Text style={notificationButtonText(tokens, boldText, color)}>{label}</Text>
            )}
          </>
        )}
      </CompositeAction>
    );
  }
  return (
    <View style={{ gap }}>
      <View style={row}>
        <Text
          accessibilityRole="header"
          style={{
            ...typography['title-1'],
            color: ink,
            fontWeight: tokens['ki-typography-weight-body-semibold'],
            flexGrow: 1,
            flexShrink: 1,
          }}
        >
          {title}
        </Text>
        {action(markAllLabel, 'mark-all-read', !unreadCount)}
        {!!settingsLabel && action(settingsLabel, 'settings')}
      </View>
      <View
        accessibilityLabel={filterLabel}
        role="group"
        style={{
          flexDirection: 'row',
          backgroundColor: tokens['ki-segmented-track-bg'],
          borderRadius: tokens['ki-segmented-radius'],
          gap: tokens['ki-segmented-track-gap'],
          padding: tokens['ki-segmented-track-padding'],
        }}
      >
        {filters.map(([value, label]) => {
          const selected = filter === value;
          const segmentFill =
            tokens[selected ? 'ki-segmented-selected-bg' : 'ki-segmented-item-bg'];
          return (
            <CompositeAction
              key={value}
              label={label}
              accessibilityState={{ selected }}
              onFocus={() => {
                // Hardware focus can reach a filter before the native Modal reports onShow.
                entryFocus.current = null;
              }}
              onActivate={() => {
                entryFocus.current = null;
                onFilter(value);
              }}
              focusStyle={notificationFocus(
                tokens,
                selected ? tokens['ki-segmented-selected-shadow'] : [],
              )}
              radius={tokens['ki-segmented-item-radius']}
              paint={{
                fill: segmentFill,
                ink: tokens[selected ? 'ki-segmented-selected-fg' : 'ki-segmented-item-fg'],
                hoverFill: segmentFill,
                hoverOverlay: tokens['ki-button-quaternary-neutral-hover-bg'] ?? null,
                ...(!reducedMotion && { pressedScale: tokens['ki-motion-scale-pressed'] }),
                shadow: selected ? tokens['ki-segmented-selected-shadow'] : undefined,
              }}
              style={{
                flexGrow: 1,
                flexBasis: tokens['ki-layout-spacing-zero'],
                flexShrink: 1,
                paddingHorizontal: tokens['ki-segment-padding-inline-xs'],
                borderWidth: tokens['ki-segmented-selected-border-width'],
                borderColor: selected
                  ? tokens['ki-segmented-selected-border-color']
                  : tokens['ki-outline-none'],
              }}
            >
              {(color) => (
                <Text
                  style={{
                    color,
                    fontFamily: tokens['ki-typography-family-base'],
                    fontSize: tokens['ki-segment-font-size-xs'],
                    lineHeight: tokens['ki-segment-line-height-xs'],
                    fontWeight: boldText
                      ? tokens['ki-typography-weight-body-bold']
                      : tokens['ki-segment-font-weight'],
                    flexShrink: 1,
                    textAlign: 'center',
                  }}
                >
                  {label}
                </Text>
              )}
            </CompositeAction>
          );
        })}
      </View>
      {!groups.size && <Text style={{ ...text, color: supporting }}>{emptyLabel}</Text>}
      {[...groups].map(([group, entries]) => (
        <View key={group} style={{ gap }}>
          {!!group && (
            <Text
              accessibilityRole="header"
              style={{
                ...typography['caption-1'],
                color: supporting,
                fontWeight: boldText
                  ? tokens['ki-typography-weight-body-bold']
                  : tokens['ki-typography-weight-body-semibold'],
              }}
            >
              {group}
            </Text>
          )}
          {entries.map((item) => (
            <NotificationActionRow
              key={item.id}
              item={item}
              unread={isUnread(item)}
              unreadLabel={unreadLabel}
              onActivate={() => {
                onOpenItem(item);
              }}
              onAction={(value) => {
                onItemAction(item.id, value);
              }}
            />
          ))}
        </View>
      ))}
      {!!viewAllLabel && action(viewAllLabel, 'view-all')}
    </View>
  );
}
