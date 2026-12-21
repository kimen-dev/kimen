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

import { canonicalGenUiViews } from './genui-registry.js';
import { passiveAccessibility } from './passive-focus.js';
import { CompositeAction } from './composite-action.js';
import { ConversationTranscript } from './conversation-context.js';
import { conversationMessage } from './conversation-markers.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { announceFeedback } from './feedback-announcement.js';
import { formInk } from './form-contrast.js';
import { gradientPaint } from './gradient-paint.js';
import { resolveKiMessageProps } from './generated/ki-message.js';
import type { KiMessageProps } from './generated/ki-message.js';
import { nativeContent } from './native-content.js';
import { separatorBoundary } from './separator-paint.js';
import { useOverlayValue } from './overlay-value.js';
import { usePointerHover } from './pointer-hover.js';
import { useLocalizer } from './locale-text.js';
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
    testID,
  } = resolveKiMessageProps(props);
  const { direction, increasedContrast, reducedTransparency, tokens } =
    useComponentTheme('ki-conversation');
  const earlier = use(ConversationTranscript);
  const [disclosed, setDisclosed] = useState(false);
  const { hovered, pointer } = usePointerHover();
  const [selected, setSelected] = useOverlayValue(feedback, Object.hasOwn(props, 'feedback'));
  const [pendingFeedback, setPendingFeedback] = useState<KiMessageProps['feedback']>();
  const localized = useLocalizer('ki-message');
  const name = messageAuthor(role, author, localized);
  const assistant = role === 'assistant';
  const event = role === 'event';
  const showActionsText = localized('showActionsLabel', showActionsLabel);
  const toolbar = assistant && actionsLabel?.trim();
  const branches = assistant ? replyBranches(branchIndex ?? 1, branchCount ?? 1) : undefined;
  const status = branches
    ? replyBranchStatus(branches, localized('branchStatusLabel', branchStatusLabel ?? ''))
    : '';
  const shown = !earlier || hovered || disclosed || (!toolbar && !branches);
  const previousStatus = useRef(status);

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
  // The event text sits between its rules at this fraction of the line.
  const eventAlign = tokens['ki-message-event-align'];
  const eventEdge = tokens['ki-message-event-text-align'];
  const eventTowardStart = eventEdge === 'start' || eventEdge === 'flex-start';
  const eventTowardEnd = eventEdge === 'end' || eventEdge === 'flex-end';
  const body = {
    ...text,
    fontSize: event ? fontSize : tokens['ki-typography-size-body-2'],
    fontWeight: tokens['ki-typography-weight-body-normal'],
    textAlign: !event
      ? 'auto'
      : eventTowardStart
        ? 'auto'
        : eventTowardEnd
          ? direction === 'rtl'
            ? 'left'
            : 'right'
          : 'center',
  } as const;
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
      setSelected(kind);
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
        paint={
          target === undefined
            ? { fill: tokens['ki-surface-disabled-low-em'], ink: tokens['ki-text-base-em'] }
            : { fill: surface, ink: pressedInk }
        }
        onActivate={() => {
          if (target !== undefined) onKiBranchChange?.({ index: target });
        }}
      >
        {(color) => glyph(left ? 'chevron-left' : 'chevron-right', color)}
      </CompositeAction>
    );
  }

  const rule = separatorBoundary(tokens['ki-control-border-width'], tokens['ki-outline-low-em']);
  return (
    <View
      testID={
        testID ??
        (user ? 'kimen-message-user' : event ? 'kimen-message-event' : 'kimen-message-assistant')
      }
      role="article"
      {...(earlier && assistant ? pointer : undefined)}
      style={
        user
          ? {
              direction,
              backgroundColor: surface,
              experimental_backgroundImage:
                increasedContrast || reducedTransparency
                  ? undefined
                  : gradientPaint(tokens['ki-message-user-bg-image'], ink),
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
              alignSelf: event
                ? eventAlign < 0.25
                  ? 'flex-start'
                  : eventAlign > 0.75
                    ? 'flex-end'
                    : 'stretch'
                : 'stretch',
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
      {event && eventAlign > 0 && <View style={{ ...rule, flex: eventAlign * 2 }} />}
      <View
        style={{
          flex: user || event ? undefined : 1,
          flexShrink: event ? 1 : undefined,
          minWidth: zero,
          gap,
        }}
      >
        <View
          {...passiveAccessibility()}
          role="heading"
          accessibilityLabel={name}
          accessibilityState={{ busy: streaming }}
          pointerEvents="none"
          style={{ position: 'absolute', top: zero, bottom: zero, start: zero, end: zero }}
        />
        <View
          style={{
            flexDirection: 'row',
            flexWrap: event ? 'nowrap' : 'wrap',
            alignItems: 'center',
            justifyContent:
              !event || eventTowardStart ? 'flex-start' : eventTowardEnd ? 'flex-end' : 'center',
            gap,
          }}
        >
          {event && !!iconName && glyph(iconName, ink)}
          {nativeContent(children, { ...body, flexShrink: 1 })}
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap }}>
          {shown && toolbar && (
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
          {(shown || !toolbar) && nativeContent(actions, text)}
          {shown && branches && (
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
              {branchControl(
                'previous',
                localized('previousBranchLabel', previousBranchLabel ?? ''),
              )}
              <Text
                {...passiveAccessibility()}
                accessibilityLabel={status}
                role="status"
                style={text}
              >
                {status}
              </Text>
              {branchControl('next', localized('nextBranchLabel', nextBranchLabel ?? ''))}
            </View>
          )}
          {!shown && (
            <CompositeAction
              label={showActionsText}
              paint={{ fill: surface, ink: pressedInk }}
              style={{ alignSelf: 'flex-start' }}
              onActivate={() => {
                setDisclosed(true);
              }}
            >
              {(color) => <Text style={{ ...text, color, flexShrink: 1 }}>{showActionsText}</Text>}
            </CompositeAction>
          )}
        </View>
      </View>
      {event && eventAlign < 1 && <View style={{ ...rule, flex: (1 - eventAlign) * 2 }} />}
    </View>
  );
}

Object.defineProperty(KiMessage, conversationMessage, { value: true });

canonicalGenUiViews.set(KiMessage, 'ki-message');
