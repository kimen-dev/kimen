import '#kimen-glyph/arrow-down';

import {
  conversationAwayFromEnd,
  isAtConversationEnd,
  shouldFollowConversation,
} from '#kimen-shared/ki-conversation-scroll';
import { messageAuthor } from '#kimen-shared/ki-message-behavior';
import { isAssistantReplyRole } from '#kimen-shared/ki-message-reply-order';
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { FlatList, Text, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { passiveAccessibility } from './ai-passive-focus.js';
import { CompositeAction } from './composite-action.js';
import {
  ConversationTranscript,
  conversationMessage,
  conversationReader,
} from './conversation-context.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { announceFeedback } from './feedback-announcement.js';
import { resolveKiConversationProps } from './generated/ki-conversation.js';
import type { KiMessageProps } from './generated/ki-message.js';
import type { KiConversationProps } from './generated/ki-conversation.js';
import { nativeContent } from './native-content.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

export type { KiConversationProps } from './generated/ki-conversation.js';

type TranscriptItem = ReturnType<typeof Children.toArray>[number];
function transcriptItems(children: ReactNode, scope = ''): TranscriptItem[] {
  return Children.toArray(children).flatMap((node) => {
    if (!isValidElement<{ children?: ReactNode }>(node)) return [node];
    if (node.type === Fragment) {
      return transcriptItems(node.props.children, scope + JSON.stringify(node.key));
    }
    return [scope ? cloneElement(node, { key: scope + JSON.stringify(node.key) }) : node];
  });
}

function transcriptMessage(item: TranscriptItem) {
  if (!isValidElement<KiMessageProps>(item)) return undefined;
  const read = conversationReader(item.type, conversationMessage);
  return read ? { props: item.props, read } : undefined;
}

function itemKey(item: TranscriptItem, index: number): string {
  return isValidElement(item) && item.key !== null ? item.key : String(index);
}

function useTranscriptAnnouncements(items: readonly TranscriptItem[]) {
  const prior = useRef<ReadonlyMap<string, boolean> | undefined>(undefined);
  const mounted = useRef(new Map<string, () => string | undefined>());
  const pending = useRef(
    new Map<
      string,
      {
        message: NonNullable<ReturnType<typeof transcriptMessage>>;
        requiresMounted: boolean;
      }
    >(),
  );
  const flush = useCallback(() => {
    for (const [
      key,
      {
        message: { props, read },
        requiresMounted,
      },
    ] of pending.current) {
      const readMounted = mounted.current.get(key);
      if (requiresMounted && !readMounted && props.announcementText === undefined) continue;
      const body =
        props.announcementText ?? (readMounted ? readMounted() : (read(props.children) ?? ''));
      if (body === undefined) continue;
      pending.current.delete(key);
      const name = messageAuthor(props.messageRole ?? 'assistant', props.author);
      announceFeedback(body ? `${name}. ${body}` : name, false);
    }
  }, []);

  const speech = useMemo(() => {
    const changed = () => {
      if (pending.current.size) void Promise.resolve().then(flush);
    };
    return {
      changed,
      register(key: string, read: () => string | undefined) {
        mounted.current.set(key, read);
        changed();
        return () => {
          mounted.current.delete(key);
        };
      },
    };
  }, [flush]);

  useEffect(() => {
    const previous = prior.current;
    const committed = new Map<string, boolean>();
    prior.current = committed;
    items.forEach((item, index) => {
      const message = transcriptMessage(item);
      if (!message) return;
      const { props } = message;
      const key = itemKey(item, index);
      const streaming = props.streaming === true;
      committed.set(key, streaming);
      const waiting = pending.current.get(key);
      if (!streaming && (waiting || (previous && previous.get(key) !== false))) {
        pending.current.set(key, {
          message,
          requiresMounted: waiting?.requiresMounted ?? mounted.current.has(key),
        });
      }
    });
    for (const key of pending.current.keys()) {
      if (committed.get(key) !== false) pending.current.delete(key);
    }
    flush();
  }, [items, flush]);

  useEffect(() => {
    const queued = pending.current;
    return () => {
      queued.clear();
    };
  }, []);
  return speech;
}

export function KiConversation(props: KiConversationProps) {
  const { children, jumpLabel, label, stickToBottom } = resolveKiConversationProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-conversation', 'ki-button');
  const list = useRef<FlatList<TranscriptItem>>(null);
  const heading = useRef<OverlayFocusTarget>(null);
  const nameSize = tokens['ki-layout-spacing-xs'];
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
  const items = useMemo(() => transcriptItems(children), [children]);
  const speech = useTranscriptAnnouncements(items);
  let latest = -1;
  items.forEach((item, index) => {
    const message = transcriptMessage(item)?.props;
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
    if (restore) focusOverlayTarget(heading.current);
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
      style={{ direction, flex: 1, minWidth: zero, maxWidth: tokens['ki-conversation-max-width'] }}
    >
      <View
        ref={heading}
        {...passiveAccessibility()}
        accessibilityRole="header"
        accessibilityLabel={label}
        pointerEvents="none"
        style={{ position: 'absolute', top: zero, start: zero, width: nameSize, height: nameSize }}
      />
      <FlatList
        ref={list}
        accessible={false}
        focusable={false}
        role="list"
        testID="kimen-conversation-viewport"
        data={items}
        keyExtractor={itemKey}
        renderItem={({ item, index }) => (
          <ConversationTranscript.Provider
            value={{ earlier: index < latest, key: itemKey(item, index), speech }}
          >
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
            label={jumpLabel}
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
                  {jumpLabel}
                </Text>
              </>
            )}
          </CompositeAction>
        </View>
      )}
    </View>
  );
}
