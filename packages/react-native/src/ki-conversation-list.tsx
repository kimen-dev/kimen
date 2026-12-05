import '#kimen-glyph/square-pen';

import { arrayData } from '#kimen-shared/array-data';
import {
  conversationDeleteFocus,
  conversationMetadata,
  conversationRename,
  conversationRowAction,
  groupConversations,
} from '#kimen-shared/ki-conversation-list-data';
import type { KiConversationHistoryItem } from '#kimen-shared/ki-conversation-list-data';
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { passiveAccessibility } from './passive-focus.js';
import { CompositeAction } from './composite-action.js';
import { DeferredCompositeSheet } from './deferred-composite-sheet.js';
import { useFocusOutline } from './content-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiConversationListProps } from './generated/ki-conversation-list.js';
import { resolveKiConversationListProps } from './generated/ki-conversation-list.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiConversationHistoryItem,
  KiConversationListProps,
} from './generated/ki-conversation-list.js';

const HistoryDeleteAction = lazy(async () => ({
  default: (await import('./conversation-delete-action.js')).ConversationDeleteAction,
}));

const HistoryRow = lazy(async () => ({
  default: (await import('./conversation-history-row.js')).HistoryRow,
}));

export function KiConversationList(props: KiConversationListProps) {
  const options = resolveKiConversationListProps(props);
  const {
    cancelLabel,
    confirmDeleteLabel,
    deleteLabel,
    emptyLabel,
    items,
    itemsJson,
    label,
    locale,
    newLabel,
    onKiDelete,
    onKiNewConversation,
    onKiOpenConversation,
    onKiPin,
    onKiRename,
    pinnedLabel,
    readOnly,
    recentLabel,
    runningLabel,
    searchLabel,
    searchable,
    todayLabel,
    yesterdayLabel,
  } = options;
  const { direction, tokens } = useComponentTheme('ki-conversation-list', 'ki-menu');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ id: string; draft: string }>();
  const [deleting, setDeleting] = useState<KiConversationHistoryItem>();
  const [deleteReport, setDeleteReport] = useState<string>();
  const searchFocus = useFocusOutline();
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
            <Suspense
              fallback={group.items.map((item) => {
                const metadata = conversationMetadata(item);
                const caption = {
                  color: tokens['ki-text-med-em'],
                  fontSize: tokens['ki-typography-size-caption-2'],
                };
                return (
                  <View key={item.id}>
                    <Text style={{ color: ink, fontSize: tokens['ki-typography-size-body'] }}>
                      {item.title}
                    </Text>
                    {metadata && <Text style={caption}>{metadata}</Text>}
                    {item.running && <Text style={caption}>{runningLabel}</Text>}
                  </View>
                );
              })}
            >
              {group.items.map((item) => (
                <HistoryRow
                  key={item.id}
                  item={item}
                  trustedItems={Array.isArray(items)}
                  options={options}
                  editing={editing?.id === item.id ? editing.draft : undefined}
                  onOpen={onKiOpenConversation}
                  setTarget={(target) => {
                    if (target) rowTargets.current.set(item.id, target);
                    else rowTargets.current.delete(item.id);
                  }}
                  manage={(value) => {
                    manage(value, item);
                  }}
                  setDraft={(draft) => {
                    setEditing({ id: item.id, draft });
                  }}
                  finishRename={(cancelled) => {
                    finishRename(item, cancelled);
                  }}
                />
              ))}
            </Suspense>
          </View>
        ))}
      </ScrollView>
      <DeferredCompositeSheet
        open={!readOnly && deleting !== undefined}
        setOpen={() => {
          setDeleting(undefined);
        }}
        role="dialog"
        label={confirmDeleteLabel}
        loading={[confirmDeleteLabel]}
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
          <HistoryDeleteAction
            confirmation={confirmDeleteLabel}
            label={deleteLabel}
            fill={fill}
            ink={ink}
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
          />
        )}
      </DeferredCompositeSheet>
    </View>
  );
}
