import '#kimen-glyph/bell';
import {
  isNotificationUnread,
  reconcileNotificationReadState,
} from '#kimen-shared/ki-notification-center-read';
import { Children, isValidElement, lazy, useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';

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
import { KiCounter } from './ki-counter.js';
import { notificationButton } from './notification-button.js';
import { notificationDeclarations } from './notification-declaration.js';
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

const NotificationFeed = lazy(async () => ({
  default: (await import('./notification-feed.js')).NotificationFeed,
}));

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
  const { tokens, reducedMotion, increasedContrast } = useComponentTheme(
    'ki-notification-center',
    'ki-button',
    'ki-icon-button',
    'ki-icon',
    'ki-segmented-control',
    'ki-avatar',
    'ki-feature-icon',
  );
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
  const gap = tokens['ki-layout-spacing-md'];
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
  function reportHeaderAction(value: string) {
    if (value === 'mark-all-read') {
      const readIds = unread.map(({ id }) => id);
      markRead(readIds);
      setSelection({ value, readIds });
    } else setSelection({ value });
  }
  return (
    <>
      {!external && (
        <CompositeAction
          controlRef={opener}
          label={name}
          accessibilityState={{ expanded: open }}
          {...notificationButton(tokens, 'quaternary', false, true, reducedMotion)}
          radius={tokens['ki-button-md-radius']}
          onActivate={() => {
            setOpen(!open);
          }}
        >
          {(color) => (
            <>
              <DecorativeGlyph
                name="bell"
                ink={color}
                size={tokens['ki-icon-button-md-icon-size']}
                strokeWidth={tokens['ki-glyph-stroke-width']}
              />
              {!!unread.length && (
                <View
                  pointerEvents="none"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    position: 'absolute',
                    top: tokens['ki-layout-spacing-zero'],
                    end: tokens['ki-layout-spacing-zero'],
                  }}
                >
                  <KiCounter tone="primary" value={unread.length} />
                </View>
              )}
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
          <NotificationFeed
            entryFocus={entryFocus}
            title={title}
            markAllLabel={localized('markAllLabel', markAllLabel)}
            settingsLabel={settingsLabel}
            filterLabel={localized('filterLabel', filterLabel)}
            emptyLabel={localized('emptyLabel', emptyLabel)}
            unreadLabel={localized('unreadLabel', unreadLabel)}
            viewAllLabel={viewAllLabel}
            unreadCount={unread.length}
            filter={filter}
            filters={filters}
            groups={groups}
            isUnread={(item) => isNotificationUnread(item, activeRead)}
            onFilter={setFilter}
            onHeaderAction={reportHeaderAction}
            onOpenItem={openItem}
            onItemAction={(id, value) => {
              setSelection({ id, value });
            }}
          />
        )}
      </CompositeSheet>
    </>
  );
}
