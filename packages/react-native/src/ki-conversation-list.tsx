import '#kimen-glyph/ellipsis';
import '#kimen-glyph/square-pen';

import { arrayData } from '#kimen-shared/array-data';
import {
  conversationDeleteFocus,
  conversationRename,
  conversationRowAction,
  groupConversations,
  isCurrentConversation,
} from '#kimen-shared/ki-conversation-list-data';
import type { KiConversationHistoryItem } from '#kimen-shared/ki-conversation-list-data';
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { passiveAccessibility } from './ai-passive-focus.js';
import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiConversationListProps } from './generated/ki-conversation-list.js';
import { resolveKiConversationListProps } from './generated/ki-conversation-list.js';
import type { SimpleMenuAction } from './simple-action-menu.js';
import { overlayActivation } from './overlay-activation.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiConversationHistoryItem,
  KiConversationListProps,
} from './generated/ki-conversation-list.js';

interface HistoryOptionsProps {
  name: string;
  ink: string;
  items: readonly SimpleMenuAction[];
  closeLabel: string;
  onSelect: (value: string) => void;
}

const HistoryMenu = lazy(async () => ({
  default: (await import('./conversation-history-menu.js')).ConversationHistoryMenu,
}));
const HistoryDeleteSheet = lazy(async () => ({
  default: (await import('./composite-sheet.js')).CompositeSheet,
}));

function HistoryOptions({ name, ink, items, closeLabel, onSelect }: HistoryOptionsProps) {
  const { tokens } = useComponentTheme();
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState<boolean>();
  const [, setLayout] = useState<LayoutChangeEvent['nativeEvent']['layout']>();
  const container = useRef<OverlayFocusTarget>(null);
  const control = useRef<OverlayFocusTarget>(null);
  const target = tokens['ki-layout-touch-target'];
  const activation = overlayActivation({ onAccessibilityTap: () => undefined }, () => {
    setOpen((previous) => !previous);
  });
  return (
    <>
      <View
        ref={container}
        collapsable={false}
        style={{ alignSelf: 'flex-start' }}
        onLayout={
          open
            ? ({ nativeEvent }) => {
                setLayout(nativeEvent.layout);
              }
            : undefined
        }
      >
        <Pressable
          ref={control}
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityState={{ expanded: open ?? false }}
          focusable
          {...activation}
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
      </View>
      {open !== undefined && (
        <Suspense fallback={null}>
          <HistoryMenu
            actions={items}
            closeLabel={closeLabel}
            label={name}
            measuredAnchor={{ container, control }}
            onSelect={({ value }) => {
              onSelect(value);
            }}
            open={open}
            setOpen={setOpen}
          />
        </Suspense>
      )}
    </>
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
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ id: string; draft: string }>();
  const [deleting, setDeleting] = useState<KiConversationHistoryItem>();
  const [deleteSheetUsed, setDeleteSheetUsed] = useState(false);
  const [deleteReport, setDeleteReport] = useState<{ id: string }>();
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
  const headings = new Map([
    ['pinned', pinnedLabel],
    ['today', todayLabel],
    ['yesterday', yesterdayLabel],
    ['recent', recentLabel],
  ]);
  const fill = tokens['ki-conversation-list-bg'];
  const ink = tokens['ki-conversation-list-fg'];
  const gap = tokens['ki-layout-spacing-sm'];
  const field = {
    flex: 1,
    minWidth: tokens['ki-layout-spacing-zero'],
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
    if (!deleteReport) return;
    setDeleteReport(undefined);
    onKiDelete?.(deleteReport);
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
        setDeleteSheetUsed(true);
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
          style={{ ...field, flex: undefined }}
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
              {group.month ?? headings.get(group.key)}
            </Text>
            {group.items.map((item) => {
              const selected = isCurrentConversation(item, current);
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
                        style={field}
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
                          selected
                            ? currentLabel.replaceAll('{label}', () => item.title)
                            : item.title
                        }
                        accessibilityState={{ selected }}
                        paint={{ fill: rowFill, ink: rowInk, pressedFill: rowFill }}
                        style={{
                          flex: 1,
                          justifyContent: 'flex-start',
                          borderStartWidth: tokens['ki-control-border-width'],
                          borderStartColor: selected ? rowInk : tokens['ki-surface-transparent'],
                        }}
                        onActivate={() => onKiOpenConversation?.({ id: item.id })}
                      >
                        {(color) => (
                          <Text
                            style={{
                              color,
                              flexShrink: 1,
                              fontSize: tokens['ki-typography-size-body'],
                            }}
                          >
                            {item.title}
                          </Text>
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
                          onSelect={(value) => {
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
      {deleteSheetUsed && (
        <Suspense fallback={null}>
          <HistoryDeleteSheet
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
                    setDeleteReport({ id: deleting.id });
                  }}
                >
                  {(color) => <Text style={{ color }}>{deleteLabel}</Text>}
                </CompositeAction>
              </>
            )}
          </HistoryDeleteSheet>
        </Suspense>
      )}
    </View>
  );
}
