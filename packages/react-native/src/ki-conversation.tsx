import '#kimen-glyph/arrow-down';

import {
  conversationAwayFromEnd,
  isAtConversationEnd,
  shouldFollowConversation,
} from '#kimen-shared/ki-conversation-scroll';
import { localizeText } from '#kimen-shared/locale-registry';
import { messageAuthor } from '#kimen-shared/ki-message-behavior';
import { isAssistantReplyRole } from '#kimen-shared/ki-message-reply-order';
import { isValidElement, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, Text, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { authoredChildren } from './authored-children.js';
import { CompositeAction } from './composite-action.js';
import { useFocusOutline } from './content-focus.js';
import { ConversationTranscript } from './conversation-context.js';
import { conversationMarker, conversationMessage } from './conversation-markers.js';
import { messageSourceText } from './conversation-content.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { announceFeedback } from './feedback-announcement.js';
import { resolveKiConversationProps } from './generated/ki-conversation.js';
import type { KiMessageProps } from './generated/ki-message.js';
import type { KiConversationProps } from './generated/ki-conversation.js';
import { nativeContent } from './native-content.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export type { KiConversationProps } from './generated/ki-conversation.js';

type TranscriptItem = ReturnType<typeof authoredChildren>[number];

function transcriptMessage(item: TranscriptItem) {
  if (!isValidElement<KiMessageProps>(item)) return undefined;
  return conversationMarker(item.type, conversationMessage) ? item.props : undefined;
}

function itemKey(item: TranscriptItem, index: number): string {
  return isValidElement(item) && item.key !== null ? item.key : String(index);
}

// A role's name in the page locale. A stable function: the announcement effect
// must not run again when only the render does.
const localizeAuthor = (key: string, value: string): string =>
  localizeText('ki-message', key, value);

function useTranscriptAnnouncements(
  items: readonly TranscriptItem[],
  replyAnnouncementLabel: string,
) {
  const prior = useRef<ReadonlyMap<string, boolean> | undefined>(undefined);
  useEffect(() => {
    const previous = prior.current;
    const committed = new Map<string, boolean>();
    prior.current = committed;
    items.forEach((item, index) => {
      const props = transcriptMessage(item);
      if (!props) return;
      const key = itemKey(item, index);
      const streaming = props.streaming === true;
      committed.set(key, streaming);
      if (!previous || streaming || previous.get(key) === false) return;
      const explicit = props.announcement?.trim();
      if (explicit) {
        announceFeedback(explicit, false);
        return;
      }
      const role = props.messageRole ?? 'assistant';
      const name = messageAuthor(role, props.author, localizeAuthor);
      const body = props.announcementText ?? messageSourceText(props.children);
      announceFeedback(
        body ? `${name}. ${body}` : isAssistantReplyRole(role) ? replyAnnouncementLabel : name,
        false,
      );
    });
  }, [items, replyAnnouncementLabel]);
}

export function KiConversation(props: KiConversationProps) {
  const { children, jumpLabel, label, replyAnnouncementLabel, stickToBottom, testID } =
    resolveKiConversationProps(props);
  const text = useLocalizer('ki-conversation');
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-conversation', 'ki-button');
  const { events: viewportFocus, outline } = useFocusOutline();
  const list = useRef<FlatList<TranscriptItem>>(null);
  const entry = useRef<OverlayFocusTarget>(null);
  const ios = Platform.OS === 'ios';
  const entrySize = tokens['ki-layout-spacing-xs'];
  const zero = tokens['ki-layout-spacing-zero'];
  const position = useRef({
    offset: zero,
    content: zero,
    viewport: zero,
    followed: undefined as number | undefined,
    jump: undefined as number | undefined,
    away: false,
    dragging: false,
  });
  const [away, setAway] = useState(false);
  const items = useMemo(() => authoredChildren(children), [children]);
  useTranscriptAnnouncements(items, text('replyAnnouncementLabel', replyAnnouncementLabel));
  let latest = -1;
  items.forEach((item, index) => {
    const message = transcriptMessage(item);
    if (message && isAssistantReplyRole(message.messageRole)) latest = index;
  });

  function updateAway(value: boolean) {
    position.current.away = value;
    setAway(value);
  }

  function scrollToEnd() {
    const current = position.current;
    const restore = current.jump !== undefined;
    current.jump = undefined;
    current.followed = Math.max(zero, current.content - current.viewport);
    list.current?.scrollToEnd({ animated: false });
    updateAway(false);
    if (restore) focusOverlayTarget(ios ? entry.current : list.current?.getNativeScrollRef());
  }

  function followGrowth() {
    const current = position.current;
    if (
      !current.dragging &&
      current.viewport > zero &&
      shouldFollowConversation(
        stickToBottom,
        current.away,
        isAtConversationEnd(current.offset, current.content, current.viewport),
        current.jump !== undefined,
      )
    )
      scrollToEnd();
  }

  useLayoutEffect(() => {
    const current = position.current;
    current.jump = undefined;
    current.followed = undefined;
    current.away = false;
    setAway(false);
    if (stickToBottom && !current.dragging && current.viewport > zero) {
      current.followed = Math.max(zero, current.content - current.viewport);
      list.current?.scrollToEnd({ animated: false });
    }
  }, [stickToBottom, zero]);

  function onScroll({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) {
    const current = position.current;
    current.offset = nativeEvent.contentOffset.y;
    current.viewport = nativeEvent.layoutMeasurement.height;
    const extent = nativeEvent.contentSize.height;
    const atEnd = isAtConversationEnd(current.offset, extent, current.viewport);
    if (!stickToBottom) return;

    if (current.jump !== undefined) {
      if (atEnd || isAtConversationEnd(current.offset, current.jump, zero)) scrollToEnd();
      return;
    }
    const next = conversationAwayFromEnd(current.away, atEnd, current.offset, current.followed);
    if (atEnd) current.followed = current.offset;
    updateAway(next);
  }

  function jumpToEnd() {
    const current = position.current;
    if (current.jump !== undefined) return;
    current.jump = Math.max(zero, current.content - current.viewport);
    if (reducedMotion || isAtConversationEnd(current.offset, current.content, current.viewport)) {
      scrollToEnd();
    } else list.current?.scrollToEnd({ animated: true });
  }

  return (
    <View
      testID={testID}
      style={{ direction, flex: 1, minWidth: zero, maxWidth: tokens['ki-conversation-max-width'] }}
    >
      {ios && (
        // A separate entry keeps the scrollport's messages reachable by VoiceOver.
        <View
          ref={entry}
          accessible
          focusable={false}
          accessibilityRole="text"
          accessibilityLabel={text('label', label)}
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: zero,
            start: zero,
            width: entrySize,
            height: entrySize,
          }}
        />
      )}
      <FlatList
        ref={list}
        accessible={false}
        focusable={stickToBottom}
        role="log"
        accessibilityLabel={ios ? undefined : text('label', label)}
        importantForAccessibility={Platform.OS === 'android' ? 'yes' : undefined}
        testID="kimen-conversation-viewport"
        {...(stickToBottom && viewportFocus)}
        style={stickToBottom ? outline : undefined}
        data={items}
        keyExtractor={itemKey}
        renderItem={({ item, index }) => (
          <ConversationTranscript.Provider value={index < latest}>
            {nativeContent(item)}
          </ConversationTranscript.Provider>
        )}
        ItemSeparatorComponent={() => <View style={{ height: tokens['ki-conversation-gap'] }} />}
        onLayout={({ nativeEvent }) => {
          position.current.viewport = nativeEvent.layout.height;
          followGrowth();
        }}
        onContentSizeChange={(_width, height) => {
          position.current.content = height;
          followGrowth();
        }}
        onScrollBeginDrag={() => {
          const current = position.current;
          current.dragging = true;
          current.jump = undefined;
          current.followed = undefined;
        }}
        onScrollEndDrag={(event) => {
          onScroll(event);
          position.current.dragging = false;
        }}
        onScroll={onScroll}
      />
      {stickToBottom && away && (
        <View
          testID="kimen-conversation-jump"
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            start: zero,
            end: zero,
            bottom: tokens['ki-conversation-jump-offset'],
            alignItems: 'center',
          }}
        >
          <CompositeAction
            label={text('jumpLabel', jumpLabel)}
            paint={{
              fill: tokens['ki-button-secondary-neutral-rest-bg'],
              ink: tokens['ki-button-secondary-neutral-rest-fg'],
              pressedFill: tokens['ki-button-secondary-neutral-active-bg'],
              pressedOverlay: tokens['ki-button-secondary-active-overlay'],
            }}
            style={{ boxShadow: [...tokens['ki-conversation-jump-shadow']] }}
            onActivate={jumpToEnd}
          >
            {(ink) => (
              <>
                <DecorativeGlyph
                  name="arrow-down"
                  size={tokens['ki-glyph-size-sm']}
                  ink={ink}
                  strokeWidth={tokens['ki-glyph-stroke-width']}
                />
                <Text style={{ color: ink, fontSize: tokens['ki-typography-size-body'] }}>
                  {text('jumpLabel', jumpLabel)}
                </Text>
              </>
            )}
          </CompositeAction>
        </View>
      )}
    </View>
  );
}
