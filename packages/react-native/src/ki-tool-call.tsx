import {
  canRetryToolCall,
  toolCallExpanded,
  toolStatusTones,
  visibleStatus,
} from '#kimen-shared/ki-tool-call-behavior';
import { formatToolCallDuration } from '#kimen-shared/ki-tool-call-duration';
import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Text, View } from 'react-native';

import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-up';
import '#kimen-glyph/wrench';

import { ActivityRing } from './activity.js';
import { DisclosureAction, useDisclosure } from './ai-disclosure.js';
import { resolveKiToolCallProps } from './generated/ki-tool-call.js';
import type { KiToolCallProps } from './generated/ki-tool-call.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiButton } from './ki-button.js';
import { KiIcon } from './ki-icon.js';
import { useComponentTheme } from './theme-context.js';

export type { KiToolCallProps } from './generated/ki-tool-call.js';

export function KiToolCall(props: KiToolCallProps): ReactElement {
  const resolved = resolveKiToolCallProps(props);
  const { tokens, typography, direction, reducedMotion } = useComponentTheme(
    'ki-tool-call',
    'ki-icon',
    'ki-spinner',
  );
  const status = visibleStatus(resolved.status);
  const [open, toggle] = useDisclosure(resolved.open, toolCallExpanded(undefined, status));
  const label = {
    pending: resolved.pendingLabel,
    running: resolved.runningLabel,
    done: resolved.doneLabel,
    failed: resolved.failedLabel,
    approval: resolved.approvalLabel,
  }[status];
  const elapsed =
    status === 'done' ? formatToolCallDuration(resolved.duration, resolved.locale) : undefined;
  const statusText = elapsed ? `${label} · ${elapsed}` : label;
  const previous = useRef(status);
  useEffect(() => {
    if (previous.current === status) return;
    previous.current = status;
    resolved.onKiToolStatusChange?.({ name: resolved.name, status, label });
  }, [status, label, resolved.name, resolved.onKiToolStatusChange]);

  const fg = tokens['ki-tool-call-fg'];
  const gap = tokens['ki-tool-call-gap'];
  const padding = tokens['ki-tool-call-padding'];
  const tone = toolStatusTones[status];
  const stateInk = tone === 'neutral' ? fg : tokens[`ki-text-${tone}-high-em`];

  function payload(name: string, value: ReactNode, coded: boolean): ReactElement | null {
    if (value == null || typeof value === 'boolean') return null;
    return (
      <View style={{ gap }}>
        <Text
          style={{
            ...typography['caption-1'],
            color: fg,
            fontSize: tokens['ki-tool-call-caption-size'],
          }}
        >
          {name}
        </Text>
        <View
          style={
            coded
              ? {
                  padding,
                  backgroundColor: tokens['ki-tool-call-code-bg'],
                  borderRadius: tokens['ki-tool-call-code-radius'],
                }
              : undefined
          }
        >
          {typeof value === 'string' || typeof value === 'number' ? (
            <Text
              style={
                coded
                  ? {
                      ...typography['body-1'],
                      color: tokens['ki-tool-call-code-fg'],
                      fontFamily: tokens['ki-tool-call-mono-family'],
                    }
                  : { ...typography['body-1'], color: fg }
              }
            >
              {value}
            </Text>
          ) : (
            value
          )}
        </View>
      </View>
    );
  }

  return (
    <View
      style={{
        direction,
        backgroundColor: tokens['ki-tool-call-bg'],
        borderColor: tokens['ki-tool-call-border'],
        borderWidth: tokens['ki-tool-call-border-width'],
        borderRadius: tokens['ki-tool-call-radius'],
      }}
    >
      <DisclosureAction
        label={[resolved.toolTitle, resolved.name, statusText].filter(Boolean).join(' ')}
        expanded={open}
        onActivate={toggle}
        style={{
          flexDirection: 'row',
          justifyContent: 'flex-start',
          flexWrap: 'wrap',
          gap: tokens['ki-tool-call-inline-gap'],
          padding,
        }}
      >
        <GlyphPresentationContext.Provider
          value={{ size: tokens['ki-tool-call-icon-size'], color: tokens['ki-tool-call-icon'] }}
        >
          <KiIcon name="wrench" />
          {resolved.toolTitle && (
            <Text style={{ ...typography['body-1'], color: fg, flexShrink: 1 }}>
              {resolved.toolTitle}
            </Text>
          )}
          <Text
            style={{
              ...typography['body-1'],
              color: fg,
              flexShrink: 1,
              fontFamily: tokens['ki-tool-call-mono-family'],
              fontSize: tokens['ki-tool-call-font-size'],
              lineHeight: tokens['ki-tool-call-line-height'],
            }}
          >
            {resolved.name}
          </Text>
          {status === 'running' && (
            <ActivityRing
              size={tokens['ki-icon-size-sm']}
              stroke={tokens['ki-spinner-stroke']}
              track={tokens['ki-spinner-track']}
              indicator={stateInk}
              duration={tokens['ki-spinner-ring-duration']}
              easing={tokens['ki-spinner-ring-easing']}
              animated={!reducedMotion}
            />
          )}
          <Text style={{ ...typography['caption-1'], color: stateInk, flexShrink: 1 }}>
            {statusText}
          </Text>
          <KiIcon name={open ? 'chevron-up' : 'chevron-down'} />
        </GlyphPresentationContext.Provider>
      </DisclosureAction>
      {open && (
        <View style={{ padding, gap }}>
          {payload(resolved.inputLabel, resolved.input, true)}
          {payload(resolved.outputLabel, resolved.output, true)}
          {status === 'failed' && payload(resolved.errorLabel, resolved.error, false)}
          {canRetryToolCall(status, resolved.retryable) && (
            <KiButton
              size="xs"
              variant="quaternary"
              onClick={() => resolved.onKiToolRetry?.({ name: resolved.name })}
            >
              {resolved.retryLabel}
            </KiButton>
          )}
        </View>
      )}
    </View>
  );
}
