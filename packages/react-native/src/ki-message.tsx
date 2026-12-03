import '#kimen-glyph/bot';
import '#kimen-glyph/chevron-left';
import '#kimen-glyph/chevron-right';
import '#kimen-glyph/search';

import {
  messageAction,
  messageAuthor,
  replyBranchAction,
  replyBranchStatus,
} from '#kimen-shared/ki-message-behavior';
import { replyBranches } from '#kimen-shared/ki-message-branches';
import { use, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { passiveAccessibility } from './ai-passive-focus.js';
import { CompositeAction } from './composite-action.js';
import { ConversationTranscript, conversationMessage } from './conversation-context.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { announceFeedback, feedbackText } from './feedback-announcement.js';
import { formInk } from './form-contrast.js';
import { resolveKiMessageProps } from './generated/ki-message.js';
import type { KiMessageProps } from './generated/ki-message.js';
import { nativeContent } from './native-content.js';
import { separatorBoundary } from './separator-paint.js';
import { useComponentTheme } from './theme-context.js';

export type { KiMessageFeedback, KiMessageProps } from './generated/ki-message.js';

type Action = NonNullable<KiMessageProps['messageActions']>[number];

export function KiMessage(props: KiMessageProps) {
  const {
    actions,
    actionsLabel,
    author,
    avatar,
    branchCount,
    branchIndex,
    branchStatusLabel,
    children,
    feedback,
    iconName,
    messageActions,
    messageRole: role = 'assistant',
    nextBranchLabel,
    onKiBranchChange,
    onKiFeedback,
    onKiRegenerate,
    previousBranchLabel,
    showActionsLabel,
    streaming,
  } = resolveKiMessageProps(props);
  const { direction, increasedContrast, tokens } = useComponentTheme('ki-conversation');
  const earlier = use(ConversationTranscript);
  const [disclosed, setDisclosed] = useState(false);
  const [localFeedback, setLocalFeedback] = useState<KiMessageProps['feedback']>();
  const [pendingFeedback, setPendingFeedback] = useState<KiMessageProps['feedback']>();
  const feedbackProvided = Object.hasOwn(props, 'feedback');
  const selected = feedbackProvided ? feedback : localFeedback;
  const name = messageAuthor(role, author);
  const assistant = role === 'assistant';
  const event = role === 'event';
  const toolbar = assistant && actionsLabel?.trim();
  const branches = assistant ? replyBranches(branchIndex ?? 1, branchCount ?? 1) : undefined;
  const status = branches ? replyBranchStatus(branches, branchStatusLabel ?? '') : '';
  const shown = !earlier || disclosed || (!toolbar && !branches);
  const bodyText = feedbackText(children);
  const announcement = bodyText ? `${name}. ${bodyText}` : name;
  const spoken = useRef(false);
  const previousStatus = useRef(status);

  useEffect(() => {
    if (streaming) {
      spoken.current = false;
    } else if (earlier !== undefined && !spoken.current) {
      spoken.current = true;
      announceFeedback(announcement, false);
    }
  }, [announcement, earlier, streaming]);

  useEffect(() => {
    if (status && status !== previousStatus.current) announceFeedback(status, false);
    previousStatus.current = status;
  }, [status]);

  useLayoutEffect(() => {
    if (!pendingFeedback) return;
    setPendingFeedback(undefined);
    onKiFeedback?.({ value: pendingFeedback });
  }, [onKiFeedback, pendingFeedback]);

  const user = role === 'user';
  const ink = user
    ? tokens['ki-message-user-fg']
    : event
      ? tokens['ki-message-event-fg']
      : tokens['ki-message-assistant-fg'];
  const surface = user ? tokens['ki-message-user-bg'] : tokens['ki-surface-s0'];
  const zero = tokens['ki-layout-spacing-zero'];
  const gap = tokens['ki-layout-spacing-sm'];
  const fontSize = event
    ? tokens['ki-typography-size-caption-2']
    : tokens['ki-typography-size-body'];
  const text = { color: ink, fontSize, fontFamily: tokens['ki-typography-family-body'] };
  const pressedInk = formInk(tokens, ink, surface);

  function glyph(glyphName: string, glyphInk: string) {
    return (
      <DecorativeGlyph
        name={glyphName}
        size={tokens['ki-glyph-size-sm']}
        ink={glyphInk}
        strokeWidth={tokens['ki-glyph-stroke-width']}
      />
    );
  }

  function activate(action: Action) {
    action.onClick?.();
    const kind = messageAction(action.kind);
    if (kind === 'regenerate') onKiRegenerate?.();
    else if (kind) {
      if (!feedbackProvided) setLocalFeedback(kind);
      setPendingFeedback(kind);
    }
  }

  function branchControl(step: 'previous' | 'next', label: string) {
    if (!branches) return null;
    const target = replyBranchAction(branches, step);
    const left = (direction === 'ltr') === (step === 'previous');
    return (
      <CompositeAction
        label={label}
        disabled={target === undefined}
        screenReaderFocusable
        paint={{ fill: surface, ink: pressedInk }}
        onActivate={() => {
          if (target !== undefined) onKiBranchChange?.({ index: target });
        }}
      >
        {(color) => glyph(left ? 'chevron-left' : 'chevron-right', color)}
      </CompositeAction>
    );
  }

  const rule = separatorBoundary(
    tokens['ki-control-border-width'],
    formInk(tokens, tokens['ki-outline-high-em'], surface),
  );
  return (
    <View
      testID={
        user ? 'kimen-message-user' : event ? 'kimen-message-event' : 'kimen-message-assistant'
      }
      role="article"
      style={
        user
          ? {
              direction,
              backgroundColor: surface,
              alignSelf: 'flex-end',
              maxWidth: tokens['ki-layout-conversation-user-max-width'] as ViewStyle['maxWidth'],
              borderRadius: tokens['ki-message-radius'],
              borderEndEndRadius: tokens['ki-layout-conversation-bubble-end-radius'],
              borderColor: pressedInk,
              borderWidth: increasedContrast ? tokens['ki-control-border-width'] : zero,
              padding: tokens['ki-layout-spacing-md'],
            }
          : {
              direction,
              alignSelf: event ? 'center' : 'stretch',
              flexDirection: 'row',
              alignItems: event ? 'center' : 'flex-start',
              gap,
            }
      }
    >
      {assistant &&
        (avatar == null ? (
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: tokens['ki-layout-spacing-9xl'],
              aspectRatio: 1,
              backgroundColor: tokens['ki-message-avatar-bg'],
              borderRadius: tokens['ki-layout-conversation-avatar-radius'],
            }}
          >
            {glyph('bot', tokens['ki-message-avatar-fg'])}
          </View>
        ) : (
          nativeContent(avatar, text)
        ))}
      {event && <View style={{ ...rule, flex: 1 }} />}
      <View style={{ flex: user ? undefined : 1, minWidth: zero, gap }}>
        <View
          {...passiveAccessibility()}
          accessibilityLabel={name}
          accessibilityState={{ busy: streaming }}
          pointerEvents="none"
          style={{ position: 'absolute', top: zero, bottom: zero, start: zero, end: zero }}
        />
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: event ? 'center' : 'flex-start',
            gap,
          }}
        >
          {event && !!iconName && glyph(iconName, ink)}
          {nativeContent(children, {
            ...text,
            flexShrink: 1,
            textAlign: event ? 'center' : 'auto',
          })}
          {streaming && (
            <View
              testID="kimen-message-caret"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                backgroundColor: ink,
                width: fontSize * tokens['ki-layout-conversation-caret-inline-size'].em,
                height: fontSize * tokens['ki-layout-conversation-caret-block-size'].em,
              }}
            />
          )}
        </View>
        {shown ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap }}>
            {toolbar && (
              <View
                role="toolbar"
                accessibilityLabel={toolbar}
                style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}
              >
                {messageActions?.map((action) => {
                  const rating = action.kind !== 'regenerate';
                  const checked = rating && selected === action.kind;
                  const paint = {
                    fill: checked ? tokens['ki-surface-s1'] : surface,
                    ink: pressedInk,
                  };
                  return (
                    <CompositeAction
                      key={action.kind}
                      label={action.label}
                      disabled={action.disabled ?? false}
                      accessibilityRole={rating ? 'togglebutton' : 'button'}
                      accessibilityState={rating ? { checked } : {}}
                      paint={paint}
                      style={
                        checked
                          ? {
                              borderWidth: tokens['ki-control-border-width'],
                              borderColor: pressedInk,
                            }
                          : {}
                      }
                      onActivate={() => {
                        activate(action);
                      }}
                    >
                      {(color) => (
                        <Text style={{ ...text, color, flexShrink: 1 }}>{action.label}</Text>
                      )}
                    </CompositeAction>
                  );
                })}
              </View>
            )}
            {nativeContent(actions, text)}
            {branches && (
              <View
                testID="kimen-message-branches"
                style={{
                  direction,
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap,
                }}
              >
                {branchControl('previous', previousBranchLabel ?? '')}
                <Text
                  {...passiveAccessibility()}
                  accessibilityLabel={status}
                  role="status"
                  style={text}
                >
                  {status}
                </Text>
                {branchControl('next', nextBranchLabel ?? '')}
              </View>
            )}
          </View>
        ) : (
          <CompositeAction
            label={showActionsLabel}
            paint={{ fill: surface, ink: pressedInk }}
            style={{ alignSelf: 'flex-start' }}
            onActivate={() => {
              setDisclosed(true);
            }}
          >
            {(color) => <Text style={{ ...text, color, flexShrink: 1 }}>{showActionsLabel}</Text>}
          </CompositeAction>
        )}
      </View>
      {event && <View style={{ ...rule, flex: 1 }} />}
    </View>
  );
}

Object.defineProperty(KiMessage, conversationMessage, { value: true });
