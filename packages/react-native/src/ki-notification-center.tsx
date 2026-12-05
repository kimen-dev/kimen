import '#kimen-glyph/bell';
import {
  isNotificationUnread,
  reconcileNotificationReadState,
} from '#kimen-shared/ki-notification-center-read';
import { Children, isValidElement, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { CompositeSheet } from './composite-sheet.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { announceFeedback } from './feedback-announcement.js';
import type { KiNotificationProps } from './generated/ki-notification.js';
import type {
  KiNotificationCenterProps,
  KiNotificationItem,
  KiNotificationSelectDetail,
} from './generated/ki-notification-center.js';
import { resolveKiNotificationCenterProps } from './generated/ki-notification-center.js';
import { notificationDeclarations } from './notification-declaration.js';
import { NotificationActionRow } from './notification-row.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import type { TriggerProps } from './overlay-trigger.js';
import { useOverlayValue } from './overlay-value.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiNotificationCenterProps,
  KiNotificationItem,
  KiNotificationAction,
  KiNotificationSelectDetail,
} from './generated/ki-notification-center.js';

export function KiNotificationCenter(props: KiNotificationCenterProps) {
  const {
    allLabel,
    children,
    closeLabel,
    emptyLabel,
    filter: requestedFilter,
    filterLabel,
    for: trigger,
    heading,
    items,
    markAllLabel,
    markedLabel,
    mentionsLabel,
    onKiSelect,
    open: requested,
    provided,
    settingsLabel,
    triggerLabel,
    unreadFilterLabel,
    unreadLabel,
    viewAllLabel,
  } = resolveKiNotificationCenterProps(props);
  const { tokens } = useComponentTheme('ki-notification-center');
  const [open, setOpen] = useOverlayValue(requested, provided.open);
  const [filter, setFilter] = useOverlayValue(requestedFilter, provided.filter);
  const [readIds, setReadIds] = useState(() => new Set<string>());
  const [selection, setSelection] = useState<KiNotificationSelectDetail>();
  const opener = useRef<OverlayFocusTarget>(null);
  const declared = useMemo(
    () =>
      items ??
      Children.toArray(children).flatMap((node) => {
        if (!isValidElement<KiNotificationProps>(node) || typeof node.type !== 'function')
          return [];
        const describe = notificationDeclarations.get(node.type);
        return describe ? [describe(node.props)] : [];
      }),
    [children, items],
  );
  const activeRead = reconcileNotificationReadState(declared, readIds);
  useLayoutEffect(() => {
    if (activeRead !== readIds) setReadIds(activeRead);
  }, [activeRead, readIds]);

  useLayoutEffect(() => {
    if (!selection) return;
    setSelection(undefined);
    onKiSelect?.(selection);
    if (selection.value === 'mark-all-read' && selection.readIds) {
      announceFeedback(markedLabel.replaceAll('{count}', String(selection.readIds.length)), false);
    }
  }, [markedLabel, onKiSelect, selection]);

  const seen = new Set<string>();
  const source = declared.filter((item) => {
    if (!item.id || !item.title || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  const previousIds = useRef(new Set(source.map(({ id }) => id)));
  useLayoutEffect(() => {
    const known = previousIds.current;
    previousIds.current = new Set(source.map(({ id }) => id));
    if (!open) return;
    const added = source.filter(
      (item) => !known.has(item.id) && isNotificationUnread(item, activeRead),
    );
    if (added.length) announceFeedback(added.map(({ title }) => title).join(' '), false);
  }, [activeRead, open, source]);

  const unread = source.filter((item) => isNotificationUnread(item, activeRead));
  const visible =
    filter === 'mentions'
      ? source.filter((item) => item.mention)
      : filter === 'unread'
        ? unread
        : source;
  const groups = new Map<string, KiNotificationItem[]>();
  for (const item of visible) {
    const name = item.group ?? '';
    const group = groups.get(name) ?? [];
    group.push(item);
    groups.set(name, group);
  }
  const count = String(unread.length);
  const ink = tokens['ki-notification-center-panel-fg'];
  const fill = tokens['ki-notification-center-panel-bg'];
  const text = { color: ink, fontSize: tokens['ki-typography-size-body'] };
  const gap = tokens['ki-layout-spacing-md'];
  const paint = { fill, ink };
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap } as const;
  const external = isValidElement<TriggerProps>(trigger);
  const content = external ? trigger.props.children : undefined;
  const triggerText =
    isValidElement<TriggerProps>(content) && content.type === Text
      ? content.props.children
      : content;
  const name = unread.length
    ? triggerLabel.replaceAll('{heading}', () => heading).replaceAll('{count}', count)
    : heading;
  const filters = [
    { value: 'all', label: allLabel },
    { value: 'mentions', label: mentionsLabel },
    { value: 'unread', label: unreadFilterLabel.replaceAll('{count}', count) },
  ] as const;
  function markRead(ids: string[]) {
    setReadIds((previous) => new Set([...previous, ...ids]));
  }
  function openItem(item: KiNotificationItem) {
    const isUnread = isNotificationUnread(item, activeRead);
    if (isUnread) markRead([item.id]);
    setSelection({ value: item.id, id: item.id, ...(isUnread ? { readIds: [item.id] } : {}) });
  }
  function action(label: string, value: string, disabled = false) {
    return (
      <CompositeAction
        label={label}
        disabled={disabled}
        paint={paint}
        onActivate={() => {
          if (value === 'mark-all-read') {
            const ids = unread.map(({ id }) => id);
            markRead(ids);
            setSelection({ value, readIds: ids });
          } else setSelection({ value });
        }}
      >
        {() => <Text style={text}>{label}</Text>}
      </CompositeAction>
    );
  }
  return (
    <>
      {!external && (
        <CompositeAction
          controlRef={opener}
          label={name}
          accessibilityState={{ expanded: open }}
          paint={paint}
          onActivate={() => {
            setOpen(!open);
          }}
          style={{ alignSelf: 'flex-start' }}
        >
          {() => (
            <>
              <DecorativeGlyph
                name="bell"
                ink={ink}
                size={tokens['ki-control-size-xs']}
                strokeWidth={tokens['ki-glyph-stroke-width']}
              />
              {!!unread.length && <Text style={text}>{count}</Text>}
            </>
          )}
        </CompositeAction>
      )}
      <CompositeSheet
        open={open}
        setOpen={setOpen}
        role="dialog"
        label={heading}
        closeLabel={closeLabel}
        ink={ink}
        trigger={trigger}
        triggerName={typeof triggerText === 'string' ? triggerText : heading}
        openerRef={external ? undefined : opener}
        placement="bottom-end"
        surface={{
          backgroundColor: fill,
          maxWidth: tokens['ki-notification-center-panel-width'],
          borderRadius: tokens['ki-corner-anchored-panel'],
          padding: gap,
        }}
      >
        {(entryFocus) => (
          <View style={{ gap }}>
            <Text
              accessibilityRole="header"
              style={{ ...text, fontWeight: tokens['ki-typography-weight-body-semibold'] }}
            >
              {heading}
            </Text>
            <View style={row}>
              {action(markAllLabel, 'mark-all-read', !unread.length)}
              {!!settingsLabel && action(settingsLabel, 'settings')}
            </View>
            <View accessibilityLabel={filterLabel} role="group" style={row}>
              {filters.map(({ value, label }) => (
                <CompositeAction
                  key={value}
                  label={label}
                  accessibilityState={{ selected: filter === value }}
                  onFocus={() => {
                    // Hardware focus can reach a filter before the native Modal reports onShow.
                    entryFocus.current = null;
                  }}
                  onActivate={() => {
                    entryFocus.current = null;
                    setFilter(value);
                  }}
                  paint={
                    filter === value
                      ? {
                          fill: tokens['ki-surface-primary-med-em'],
                          ink: tokens['ki-text-primary-on-primary'],
                        }
                      : paint
                  }
                >
                  {(color) => <Text style={{ ...text, color }}>{label}</Text>}
                </CompositeAction>
              ))}
            </View>
            {!visible.length && <Text style={text}>{emptyLabel}</Text>}
            {[...groups].map(([group, entries]) => (
              <View key={group} style={{ gap }}>
                {!!group && (
                  <Text accessibilityRole="header" style={text}>
                    {group}
                  </Text>
                )}
                {entries.map((item) => (
                  <NotificationActionRow
                    key={item.id}
                    item={item}
                    unread={isNotificationUnread(item, activeRead)}
                    unreadLabel={(title) => unreadLabel.replaceAll('{title}', () => title)}
                    onActivate={() => {
                      openItem(item);
                    }}
                    onAction={(value) => {
                      setSelection({ id: item.id, value });
                    }}
                  />
                ))}
              </View>
            ))}
            {!!viewAllLabel && action(viewAllLabel, 'view-all')}
          </View>
        )}
      </CompositeSheet>
    </>
  );
}
