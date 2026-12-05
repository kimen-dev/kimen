import '#kimen-glyph/ellipsis';
import '#kimen-glyph/square-pen';

import { arrayData } from '#kimen-shared/array-data';
import {
  conversationDeleteFocus,
  conversationHref,
  conversationMetadata,
  conversationRename,
  conversationRowAction,
  groupConversations,
  isCurrentConversation,
} from '#kimen-shared/ki-conversation-list-data';
import type { KiConversationHistoryItem } from '#kimen-shared/ki-conversation-list-data';
import { useLayoutEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { passiveAccessibility } from './passive-focus.js';
import { CompositeAction } from './composite-action.js';
import { CompositeSheet } from './composite-sheet.js';
import { useFocusOutline } from './content-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiConversationListProps } from './generated/ki-conversation-list.js';
import { resolveKiConversationListProps } from './generated/ki-conversation-list.js';
import type { KiMenuSelectDetail } from './generated/ki-menu.js';
import { dispatchNativeLink } from './navigation.js';
import { SimpleActionMenu } from './simple-action-menu.js';
import type { SimpleMenuAction } from './simple-action-menu.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type {
  KiConversationHistoryItem,
  KiConversationListProps,
} from './generated/ki-conversation-list.js';

interface HistoryOptionsProps {
  name: string;
  ink: string;
  items: readonly SimpleMenuAction[];
  closeLabel: string;
  onSelect: (detail: KiMenuSelectDetail) => void;
}

function HistoryOptions({ name, ink, items, closeLabel, onSelect }: HistoryOptionsProps) {
  const { tokens } = useComponentTheme();
  const [focused, setFocused] = useState(false);
  const target = tokens['ki-layout-touch-target'];
  return (
    <SimpleActionMenu
      anchor={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name}
          focusable
          onAccessibilityTap={() => undefined}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          style={({ pressed }) => ({
            minWidth: target,
            minHeight: target,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: tokens['ki-control-radius-item'],
            borderWidth: tokens['ki-focus-ring-width'],
            borderColor: focused || pressed ? ink : tokens['ki-surface-transparent'],
          })}
        >
          <DecorativeGlyph
            name="ellipsis"
            ink={ink}
            size={tokens['ki-glyph-size-sm']}
            strokeWidth={tokens['ki-glyph-stroke-width']}
          />
        </Pressable>
      }
      closeLabel={closeLabel}
      placement="bottom-end"
      onSelect={onSelect}
      actions={items}
    />
  );
}

export function KiConversationList(props: KiConversationListProps) {
  const options = resolveKiConversationListProps(props);
  const {
    cancelLabel,
    confirmDeleteLabel,
    current,
    currentLabel,
    deleteLabel,
    emptyLabel,
    items,
    itemsJson,
    label,
    locale,
    nameLabel,
    newLabel,
    onKiDelete,
    onKiNewConversation,
    onKiOpenConversation,
    onKiPin,
    onKiRename,
    optionsLabel,
    pinLabel,
    pinnedLabel,
    readOnly,
    recentLabel,
    renameLabel,
    runningLabel,
    searchLabel,
    searchable,
    todayLabel,
    unpinLabel,
    yesterdayLabel,
  } = options;
  const { direction, tokens } = useComponentTheme('ki-conversation-list', 'ki-menu');
  const { route } = useThemeContext();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ id: string; draft: string }>();
  const [deleting, setDeleting] = useState<KiConversationHistoryItem>();
  const [deleteReport, setDeleteReport] = useState<string>();
  const searchFocus = useFocusOutline();
  const renameFocus = useFocusOutline();
  const rowTargets = useRef(new Map<string, OverlayFocusTarget>());
  const newChat = useRef<OverlayFocusTarget>(null);
  const renameTarget = useRef<string | undefined>(undefined);
  const deleteTargets = useRef<readonly string[]>([]);
  const groups = groupConversations(
    arrayData(items, itemsJson),
    searchable ? query : '',
    new Date(),
    locale,
  );
  const headings: Record<string, string> = {
    pinned: pinnedLabel,
    today: todayLabel,
    yesterday: yesterdayLabel,
    recent: recentLabel,
  };
  const fill = tokens['ki-conversation-list-bg'];
  const ink = tokens['ki-conversation-list-fg'];
  const gap = tokens['ki-layout-spacing-sm'];
  const field = {
    flex: 1,
    minWidth: tokens['ki-layout-touch-target'],
    minHeight: tokens['ki-layout-touch-target'],
    paddingHorizontal: gap,
    borderWidth: tokens['ki-control-border-width'],
    borderRadius: tokens['ki-control-radius-item'],
    borderColor: ink,
    color: ink,
    fontSize: tokens['ki-typography-size-body'],
  };

  useLayoutEffect(() => {
    if (readOnly) {
      setEditing(undefined);
      setDeleting(undefined);
    }
  }, [readOnly]);

  useLayoutEffect(() => {
    if (editing || renameTarget.current === undefined) return;
    focusOverlayTarget(rowTargets.current.get(renameTarget.current));
    renameTarget.current = undefined;
  }, [editing]);

  useLayoutEffect(() => {
    if (deleteReport === undefined) return;
    setDeleteReport(undefined);
    onKiDelete?.({ id: deleteReport });
  }, [deleteReport, onKiDelete]);

  function manage(value: string, item: KiConversationHistoryItem) {
    if (readOnly) return;
    const action = conversationRowAction(value, item);
    switch (action?.kind) {
      case 'rename':
        setEditing({ id: action.id, draft: action.draft });
        break;
      case 'pin':
        onKiPin?.({ id: action.id, pinned: action.pinned });
        break;
      case 'delete':
        deleteTargets.current = [item.id];
        setDeleting(action.item);
        break;
    }
  }

  function finishRename(item: KiConversationHistoryItem, cancelled: boolean) {
    if (editing?.id !== item.id) return;
    renameTarget.current = item.id;
    setEditing(undefined);
    if (!cancelled) {
      const detail = conversationRename(item, editing.draft);
      if (detail) onKiRename?.(detail);
    }
  }

  return (
    <View
      testID="kimen-conversation-history"
      role="navigation"
      style={{
        direction,
        backgroundColor: fill,
        borderWidth: tokens['ki-control-border-width'],
        borderColor: tokens['ki-conversation-list-border'],
        borderRadius: tokens['ki-conversation-list-radius'],
        padding: gap,
        gap,
        flexShrink: 1,
      }}
    >
      <View
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap }}
      >
        <Text
          {...passiveAccessibility()}
          accessibilityRole="header"
          style={{ color: ink, fontSize: tokens['ki-typography-size-body'], flexShrink: 1 }}
        >
          {label}
        </Text>
        <CompositeAction
          label={newLabel}
          controlRef={newChat}
          paint={{ fill, ink }}
          onActivate={() => onKiNewConversation?.()}
        >
          {(color) => (
            <DecorativeGlyph
              name="square-pen"
              size={tokens['ki-glyph-size-sm']}
              ink={color}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          )}
        </CompositeAction>
      </View>
      {searchable && (
        <TextInput
          accessibilityLabel={searchLabel}
          placeholder={searchLabel}
          value={query}
          onChangeText={setQuery}
          {...searchFocus.events}
          style={{ ...field, flex: undefined, ...searchFocus.outline }}
        />
      )}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap }}>
        {groups.length === 0 && <Text style={{ color: ink }}>{emptyLabel}</Text>}
        {groups.map((group) => (
          <View key={group.key} style={{ gap }}>
            <Text
              {...passiveAccessibility()}
              accessibilityRole="header"
              style={{
                color: tokens['ki-text-med-em'],
                fontSize: tokens['ki-typography-size-caption-2'],
              }}
            >
              {group.month ?? headings[group.key]}
            </Text>
            {group.items.map((item) => {
              const selected = isCurrentConversation(item, current);
              const href = conversationHref(item, Array.isArray(items));
              const absolute = /^https?:/u.test(href ?? '');
              const destination = absolute || route ? href : undefined;
              const metadata = conversationMetadata(item);
              const rowName = metadata ? `${item.title}, ${metadata}` : item.title;
              const rowFill = selected ? tokens['ki-conversation-list-row-current-bg'] : fill;
              const rowInk = selected ? tokens['ki-conversation-list-row-current-fg'] : ink;
              return (
                <View
                  key={item.id}
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap,
                    backgroundColor: rowFill,
                    borderRadius: tokens['ki-control-radius-item'],
                  }}
                >
                  {!readOnly && editing?.id === item.id ? (
                    <>
                      <TextInput
                        autoFocus
                        accessibilityLabel={nameLabel}
                        returnKeyType="done"
                        value={editing.draft}
                        onChangeText={(draft) => {
                          setEditing({ id: item.id, draft });
                        }}
                        onSubmitEditing={() => {
                          finishRename(item, false);
                        }}
                        {...renameFocus.events}
                        style={{ ...field, ...renameFocus.outline }}
                      />
                      <CompositeAction
                        label={renameLabel}
                        paint={{ fill: rowFill, ink: rowInk }}
                        onActivate={() => {
                          finishRename(item, false);
                        }}
                      >
                        {(color) => <Text style={{ color }}>{renameLabel}</Text>}
                      </CompositeAction>
                      <CompositeAction
                        label={cancelLabel}
                        paint={{ fill: rowFill, ink: rowInk }}
                        onActivate={() => {
                          finishRename(item, true);
                        }}
                      >
                        {(color) => <Text style={{ color }}>{cancelLabel}</Text>}
                      </CompositeAction>
                    </>
                  ) : (
                    <>
                      <CompositeAction
                        controlRef={(target) => {
                          if (target) rowTargets.current.set(item.id, target);
                          else rowTargets.current.delete(item.id);
                        }}
                        label={
                          selected ? currentLabel.replaceAll('{label}', () => rowName) : rowName
                        }
                        accessibilityRole={destination ? 'link' : 'button'}
                        accessibilityState={{ selected }}
                        paint={{ fill: rowFill, ink: rowInk, pressedFill: rowFill }}
                        style={{
                          flex: 1,
                          justifyContent: 'flex-start',
                          borderStartWidth: tokens['ki-control-border-width'],
                          borderStartColor: selected ? rowInk : tokens['ki-surface-transparent'],
                        }}
                        onActivate={() => {
                          if (!destination) {
                            onKiOpenConversation?.({ id: item.id });
                            return;
                          }
                          dispatchNativeLink(destination, absolute, route);
                        }}
                      >
                        {(color) => (
                          <View style={{ flexShrink: 1 }}>
                            <Text style={{ color, fontSize: tokens['ki-typography-size-body'] }}>
                              {item.title}
                            </Text>
                            {metadata && (
                              <Text
                                style={{
                                  color: selected ? color : tokens['ki-text-med-em'],
                                  fontSize: tokens['ki-typography-size-caption-2'],
                                }}
                              >
                                {metadata}
                              </Text>
                            )}
                          </View>
                        )}
                      </CompositeAction>
                      {item.running && (
                        <Text
                          {...passiveAccessibility()}
                          style={{
                            color: rowInk,
                            fontSize: tokens['ki-typography-size-caption-2'],
                          }}
                        >
                          {runningLabel}
                        </Text>
                      )}
                      {!readOnly && (
                        <HistoryOptions
                          name={`${optionsLabel} ${item.title}`}
                          ink={rowInk}
                          closeLabel={cancelLabel}
                          items={[
                            { value: 'rename', label: renameLabel },
                            {
                              value: 'pin',
                              label: item.pinned ? unpinLabel : pinLabel,
                            },
                            { value: 'delete', label: deleteLabel, tone: 'danger' },
                          ]}
                          onSelect={({ value }) => {
                            manage(value, item);
                          }}
                        />
                      )}
                    </>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <CompositeSheet
        open={!readOnly && deleting !== undefined}
        setOpen={() => {
          setDeleting(undefined);
        }}
        role="dialog"
        label={confirmDeleteLabel}
        closeLabel={cancelLabel}
        ink={ink}
        lightDismiss={false}
        onClosed={() => {
          const destination = deleteTargets.current
            .map((id) => rowTargets.current.get(id))
            .find((target) => target !== undefined);
          focusOverlayTarget(destination ?? newChat.current);
        }}
        surface={{
          backgroundColor: fill,
          maxWidth: tokens['ki-menu-max-inline-size'],
          padding: gap,
          borderRadius: tokens['ki-conversation-list-radius'],
        }}
      >
        {(_entry, close) => (
          <>
            <Text style={{ color: ink, fontSize: tokens['ki-typography-size-body'] }}>
              {confirmDeleteLabel}
            </Text>
            <CompositeAction
              label={deleteLabel}
              paint={{ fill, ink }}
              disabled={!deleting}
              onActivate={() => {
                if (!deleting) return;
                deleteTargets.current = conversationDeleteFocus(
                  groups.flatMap((group) => group.items.map(({ id }) => id)),
                  deleting.id,
                );
                close();
                setDeleteReport(deleting.id);
              }}
            >
              {(color) => <Text style={{ color }}>{deleteLabel}</Text>}
            </CompositeAction>
          </>
        )}
      </CompositeSheet>
    </View>
  );
}
