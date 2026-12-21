import '#kimen-glyph/bell';
import {
  isNotificationUnread,
  reconcileNotificationReadState,
} from '#kimen-shared/ki-notification-center-read';
import { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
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
import { useLocalizer } from './locale-text.js';
import { notificationDeclarations } from './notification-declaration.js';
import { NotificationActionRow } from './notification-row.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useNamedOverlayTrigger } from './overlay-trigger-name.js';
import { useOverlayValue } from './overlay-value.js';
import { formComposite, formInk } from './form-contrast.js';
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
    testID,
  } = resolveKiNotificationCenterProps(props);
  const localized = useLocalizer('ki-notification-center');
  const title = localized('heading', heading);
  const { tokens, increasedContrast } = useComponentTheme('ki-notification-center');
  const panelBorder =
    tokens['ki-notification-center-panel-border'] ??
    tokens[increasedContrast ? 'ki-outline-control' : 'ki-outline-low-em'];
  const [open, setOpen] = useOverlayValue(requested, provided.open);
  const [filter, setFilter] = useOverlayValue(requestedFilter, provided.filter);
  const [readIds, setReadIds] = useState(() => new Set<string>());
  const [selection, setSelection] = useState<KiNotificationSelectDetail>();
  const opener = useRef<OverlayFocusTarget>(null);
  const declared =
    items ??
    Children.toArray(children).flatMap((node) => {
      if (!isValidElement<KiNotificationProps>(node) || typeof node.type !== 'function') return [];
      return notificationDeclarations.get(node.type)?.(node.props) ?? [];
    });
  const activeRead = reconcileNotificationReadState(declared, readIds);
  const unread: KiNotificationItem[] = [];
  const seen = new Set<string>();
  const groups = new Map<string, KiNotificationItem[]>();
  for (const item of declared) {
    if (!item.id || !item.title || seen.has(item.id)) continue;
    seen.add(item.id);
    const isUnread = isNotificationUnread(item, activeRead);
    if (isUnread) unread.push(item);
    if ((filter === 'mentions' && !item.mention) || (filter === 'unread' && !isUnread)) continue;
    const name = item.group ?? '';
    const group = groups.get(name);
    if (group) group.push(item);
    else groups.set(name, [item]);
  }

  const previous = useRef(seen);
  useLayoutEffect(() => {
    if (activeRead !== readIds) setReadIds(activeRead);
    if (selection) {
      setSelection(undefined);
      onKiSelect?.(selection);
      if (selection.value === 'mark-all-read' && selection.readIds) {
        announceFeedback(
          localized('markedLabel', markedLabel).replaceAll(
            '{count}',
            String(selection.readIds.length),
          ),
          false,
        );
      }
    }
    const known = previous.current;
    previous.current = seen;
    if (open) {
      const added = unread.filter(({ id }) => !known.has(id));
      if (added.length) announceFeedback(added.map(({ title }) => title).join(' '), false);
    }
  }, [activeRead, markedLabel, onKiSelect, open, readIds, seen, selection, unread]);

  const count = String(unread.length);
  const ink = tokens['ki-notification-center-panel-fg'];
  const fill = tokens['ki-notification-center-panel-bg'];
  const text = { color: ink, fontSize: tokens['ki-typography-size-body'] };
  const gap = tokens['ki-layout-spacing-md'];
  const paint = { fill, ink };
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap } as const;
  const external = isValidElement(trigger);
  const { node: namedTrigger, name: triggerName } = useNamedOverlayTrigger(trigger);
  const name = unread.length
    ? localized('triggerLabel', triggerLabel)
        .replaceAll('{heading}', () => title)
        .replaceAll('{count}', count)
    : title;
  const filters = [
    ['all', localized('allLabel', allLabel)],
    ['mentions', localized('mentionsLabel', mentionsLabel)],
    ['unread', localized('unreadFilterLabel', unreadFilterLabel).replaceAll('{count}', count)],
  ] as const;
  function markRead(ids: string[]) {
    setReadIds((previous) => new Set([...previous, ...ids]));
  }
  function openItem(item: KiNotificationItem) {
    const { id } = item;
    const readIds = isNotificationUnread(item, activeRead) ? [id] : undefined;
    if (readIds) markRead(readIds);
    setSelection({ value: id, id, ...(readIds && { readIds }) });
  }
  function action(label: string, value: string, disabled = false) {
    return (
      <CompositeAction
        label={label}
        disabled={disabled}
        paint={paint}
        onActivate={() => {
          if (value === 'mark-all-read') {
            const readIds = unread.map(({ id }) => id);
            markRead(readIds);
            setSelection({ value, readIds });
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
        testID={testID}
        open={open}
        setOpen={setOpen}
        role="dialog"
        label={title}
        closeLabel={localized('closeLabel', closeLabel)}
        ink={ink}
        trigger={namedTrigger}
        triggerName={triggerName}
        openerRef={external ? undefined : opener}
        placement="bottom-end"
        surface={{
          backgroundColor: fill,
          borderColor: increasedContrast
            ? formInk(tokens, formComposite(panelBorder, fill), [
                fill,
                formComposite(tokens['ki-overlay-high-em'], tokens['ki-surface-s0']),
              ])
            : panelBorder,
          borderWidth:
            tokens['ki-notification-center-panel-border-width'] ??
            tokens['ki-outline-hairline-width'],
          boxShadow: [
            ...(tokens['ki-notification-center-panel-shadow'] ?? tokens['ki-elevation-e3']),
          ],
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
              {title}
            </Text>
            <View style={row}>
              {action(localized('markAllLabel', markAllLabel), 'mark-all-read', !unread.length)}
              {!!settingsLabel && action(settingsLabel, 'settings')}
            </View>
            <View
              accessibilityLabel={localized('filterLabel', filterLabel)}
              role="group"
              style={row}
            >
              {filters.map(([value, label]) => (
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
            {!groups.size && <Text style={text}>{localized('emptyLabel', emptyLabel)}</Text>}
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
                    unreadLabel={localized('unreadLabel', unreadLabel)}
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
