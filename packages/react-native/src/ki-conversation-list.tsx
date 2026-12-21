import '#kimen-glyph/search';
import { KiSpinner } from './ki-spinner.js';
import '#kimen-glyph/square-pen';

import { arrayData } from '#kimen-shared/array-data';
import { conversationMetadata, groupConversations } from '#kimen-shared/ki-conversation-list-data';
import { lazy, Suspense, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { passiveAccessibility } from './passive-focus.js';
import { CompositeAction } from './composite-action.js';
import { ConversationGroups } from './conversation-groups.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiConversationListProps } from './generated/ki-conversation-list.js';
import { resolveKiConversationListProps } from './generated/ki-conversation-list.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';
import { useNativeFocus } from './native-focus.js';
import { usePointerHover } from './pointer-hover.js';
import { singleLineInput } from './single-line-input.js';
import { textFieldAppearance } from './text-field-appearance.js';

export type {
  KiConversationHistoryItem,
  KiConversationListProps,
} from './generated/ki-conversation-list.js';

const HistoryBody = lazy(async () => ({
  default: (await import('./conversation-history-body.js')).ConversationHistoryBody,
}));

// A history filter is a controlled, unnamed search field. Use the same
// native field paint as KiInput without enrolling it in an ambient KiForm.
function HistorySearch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { direction, tokens, density, typography, boldText } = useComponentTheme('ki-input');
  const { focused, focusEvents } = useNativeFocus();
  const { hovered, pointer } = usePointerHover();
  const paint = textFieldAppearance(
    tokens,
    'ki-input',
    'ki-input',
    'default',
    focused ? 'focus' : 'rest',
    focused,
  );
  const hover = hovered && !focused;
  const height = Math.max(
    tokens['ki-input-height'],
    tokens['ki-input-min-target'],
    tokens['ki-control-size-touch'],
  );
  const placeholder = hover ? tokens['ki-input-hover-placeholder-fg'] : paint.placeholder;
  return (
    <View
      {...pointer}
      style={{
        direction,
        flexDirection: 'row',
        alignItems: 'center',
        gap: tokens['ki-input-gap'],
        paddingStart: tokens['ki-input-padding-inline'],
        minHeight: height,
        ...paint.shell,
        ...(hover && {
          backgroundColor: tokens['ki-input-hover-bg'],
          borderColor: tokens['ki-input-hover-border'],
        }),
      }}
    >
      <DecorativeGlyph
        name="search"
        size={tokens['ki-glyph-size-sm']}
        ink={placeholder}
        strokeWidth={tokens['ki-glyph-stroke-width']}
      />
      <TextInput
        accessibilityRole="search"
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={label}
        placeholderTextColor={placeholder}
        {...focusEvents}
        style={{
          ...typography['body-1'],
          direction,
          writingDirection: direction,
          color: hover ? tokens['ki-input-hover-fg'] : paint.ink,
          fontWeight: boldText
            ? tokens['ki-typography-weight-body-bold']
            : tokens['ki-input-font-weight'],
          fontSize:
            density === 'touch'
              ? Math.max(tokens['ki-input-font-size'], tokens['ki-input-font-size-touch'])
              : tokens['ki-input-font-size'],
          lineHeight: tokens['ki-input-line-height'],
          ...singleLineInput(),
          flex: 1,
          minWidth: tokens['ki-control-size-touch'],
          minHeight: height,
          textAlignVertical: 'center',
          paddingBlock: tokens['ki-layout-spacing-xxs'],
          paddingEnd: tokens['ki-input-padding-inline'],
        }}
      />
    </View>
  );
}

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
          style={{
            color: ink,
            fontSize: tokens['ki-typography-size-body'],
            flexShrink: 1,
            fontWeight: tokens['ki-typography-weight-body-bold'],
          }}
        >
          {label}
        </Text>
        <CompositeAction
          label={newLabel}
          controlRef={newChat}
          paint={{
            fill: tokens['ki-button-quaternary-neutral-rest-bg'],
            ink: tokens['ki-button-quaternary-neutral-rest-fg'],
            hoverFill: tokens['ki-button-quaternary-neutral-hover-bg'] ?? fill,
            pressedFill: tokens['ki-button-quaternary-neutral-active-bg'],
          }}
          radius={tokens['ki-button-xs-radius']}
          style={{
            borderWidth: tokens['ki-control-border-width'],
            borderColor: tokens['ki-button-quaternary-neutral-rest-border'],
            paddingInline: tokens['ki-layout-spacing-xs'],
            paddingBlock: tokens['ki-layout-spacing-xs'],
          }}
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
      {searchable && <HistorySearch label={searchLabel} value={query} onChange={setQuery} />}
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
                    {item.running && <KiSpinner size="sm" label={runningLabel} />}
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
