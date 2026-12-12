import '#kimen-glyph/square-pen';

import { arrayData } from '#kimen-shared/array-data';
import { conversationMetadata, groupConversations } from '#kimen-shared/ki-conversation-list-data';
import { lazy, Suspense, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { passiveAccessibility } from './passive-focus.js';
import { CompositeAction } from './composite-action.js';
import { ConversationGroups } from './conversation-groups.js';
import { useFocusOutline } from './content-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiConversationListProps } from './generated/ki-conversation-list.js';
import { resolveKiConversationListProps } from './generated/ki-conversation-list.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiConversationHistoryItem,
  KiConversationListProps,
} from './generated/ki-conversation-list.js';

const HistoryBody = lazy(async () => ({
  default: (await import('./conversation-history-body.js')).ConversationHistoryBody,
}));

export function KiConversationList(props: KiConversationListProps) {
  const resolved = resolveKiConversationListProps(props);
  const text = useLocalizer('ki-conversation-list');
  const options = {
    ...resolved,
    cancelLabel: text('cancelLabel', resolved.cancelLabel),
    confirmDeleteLabel: text('confirmDeleteLabel', resolved.confirmDeleteLabel),
    currentLabel: text('currentLabel', resolved.currentLabel),
    deleteLabel: text('deleteLabel', resolved.deleteLabel),
    emptyLabel: text('emptyLabel', resolved.emptyLabel),
    label: text('label', resolved.label),
    nameLabel: text('nameLabel', resolved.nameLabel),
    newLabel: text('newLabel', resolved.newLabel),
    optionsLabel: text('optionsLabel', resolved.optionsLabel),
    pinLabel: text('pinLabel', resolved.pinLabel),
    pinnedLabel: text('pinnedLabel', resolved.pinnedLabel),
    recentLabel: text('recentLabel', resolved.recentLabel),
    renameLabel: text('renameLabel', resolved.renameLabel),
    runningLabel: text('runningLabel', resolved.runningLabel),
    searchLabel: text('searchLabel', resolved.searchLabel),
    todayLabel: text('todayLabel', resolved.todayLabel),
    unpinLabel: text('unpinLabel', resolved.unpinLabel),
    yesterdayLabel: text('yesterdayLabel', resolved.yesterdayLabel),
  };
  const {
    emptyLabel,
    items,
    itemsJson,
    label,
    locale,
    newLabel,
    onKiNewConversation,
    runningLabel,
    searchLabel,
    searchable,
  } = options;
  const { direction, tokens } = useComponentTheme('ki-conversation-list', 'ki-menu');
  const [query, setQuery] = useState('');
  const searchFocus = useFocusOutline();
  const newChat = useRef<OverlayFocusTarget>(null);
  const groups = groupConversations(
    arrayData(items, itemsJson),
    searchable ? query : '',
    new Date(),
    locale,
  );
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

  return (
    <View
      testID={options.testID ?? 'kimen-conversation-history'}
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
        <Suspense
          fallback={
            <ConversationGroups
              groups={groups}
              options={options}
              renderItem={(item) => {
                const metadata = conversationMetadata(item);
                const caption = { color: ink, fontSize: tokens['ki-typography-size-caption-2'] };
                return (
                  <View>
                    <Text style={{ color: ink, fontSize: tokens['ki-typography-size-body'] }}>
                      {item.title}
                    </Text>
                    {metadata && <Text style={caption}>{metadata}</Text>}
                    {item.running && <Text style={caption}>{runningLabel}</Text>}
                  </View>
                );
              }}
            />
          }
        >
          <HistoryBody options={options} groups={groups} newChat={newChat} />
        </Suspense>
      </ScrollView>
    </View>
  );
}
