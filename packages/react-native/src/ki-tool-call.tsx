import {
  canRetryToolCall,
  toolCallExpanded,
  toolStatusTones,
  visibleStatus,
} from '#kimen-shared/ki-tool-call-behavior';
import { getLocale } from '#kimen-shared/locale-registry';
import { formatToolCallDuration } from '#kimen-shared/ki-tool-call-duration';
import { isValidElement, useEffect, useMemo, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Text, View } from 'react-native';

import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-up';
import '#kimen-glyph/wrench';

import { ActivityRing } from './activity.js';
import { contentItems, normalizeContent, renderTextContent } from './ai-content.js';
import { DisclosureAction, DisclosureBody, useDisclosure } from './ai-disclosure.js';
import { passiveAccessibility } from './passive-focus.js';
import { resolveKiToolCallProps } from './generated/ki-tool-call.js';
import type { KiToolCallProps } from './generated/ki-tool-call.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiBadge } from './ki-badge.js';
import { KiButton } from './ki-button.js';
import { KiIcon } from './ki-icon.js';
import { useLocalizer } from './locale-text.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiToolCallProps } from './generated/ki-tool-call.js';

export function KiToolCall(props: KiToolCallProps): ReactElement {
  const resolved = resolveKiToolCallProps(props);
  const localized = useLocalizer('ki-tool-call');
  const { tokens, typography, direction, reducedMotion } = useComponentTheme(
    'ki-tool-call',
    'ki-icon',
    'ki-spinner',
  );
  const status = visibleStatus(resolved.status);
  const [open, toggle, setOpen] = useDisclosure(
    props.open,
    toolCallExpanded(undefined, status),
    (next) => {
      resolved.onKiToolToggle?.({ open: next });
    },
  );
  const { input, output, error } = resolved;
  const inputContent = useMemo(() => normalizeContent(input), [input]);
  const outputContent = useMemo(() => normalizeContent(output), [output]);
  const errorContent = useMemo(() => normalizeContent(error), [error]);
  const showError = status === 'failed';
  const showRetry = canRetryToolCall(status, resolved.retryable);
  const interactive =
    !resolved.passive ||
    showRetry ||
    hasPayload(inputContent) ||
    hasPayload(outputContent) ||
    (showError && hasPayload(errorContent));
  const label = {
    pending: localized('pendingLabel', resolved.pendingLabel),
    running: localized('runningLabel', resolved.runningLabel),
    done: localized('doneLabel', resolved.doneLabel),
    failed: localized('failedLabel', resolved.failedLabel),
    approval: localized('approvalLabel', resolved.approvalLabel),
  }[status];
  // Without a `locale`, the page locale of the built-in text writes the number too.
  const elapsed =
    status === 'done'
      ? formatToolCallDuration(resolved.duration, resolved.locale ?? getLocale() ?? 'en')
      : undefined;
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
  // The web shows the status as a small badge; it needs the badge group.
  const context = useThemeContext();
  const { groups } = context;
  const badge = groups.has('ki-badge');

  function hasPayload(value: ReactNode[] | null | undefined): boolean {
    if (!resolved.passive) return !!value?.length;
    return contentItems(value).some((part) => typeof part !== 'string' || !!part.trim());
  }

  function payload(
    name: string,
    value: ReactNode[] | null | undefined,
    coded: boolean,
  ): ReactElement | null {
    if (!hasPayload(value)) return null;
    // A code block or other view already frames itself: a second box would nest it.
    const framed = coded && !contentItems(value).some((part) => isValidElement(part));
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
            framed
              ? {
                  padding,
                  backgroundColor: tokens['ki-tool-call-code-bg'],
                  borderRadius: tokens['ki-tool-call-code-radius'],
                }
              : undefined
          }
        >
          <Theme.Provider
            value={
              coded
                ? {
                    ...context,
                    value: {
                      ...context.value,
                      tokens: {
                        ...context.value.tokens,
                        'ki-code-bg': tokens['ki-tool-call-code-bg'],
                      },
                    },
                  }
                : context
            }
          >
            {renderTextContent(
              value,
              framed
                ? {
                    ...typography['body-1'],
                    color: tokens['ki-tool-call-code-fg'],
                    fontFamily: tokens['ki-tool-call-mono-family'],
                  }
                : { ...typography['body-1'], color: fg },
            )}
          </Theme.Provider>
        </View>
      </View>
    );
  }

  const summaryLabel = [resolved.toolTitle, resolved.name, statusText].filter(Boolean).join(' ');
  const summaryStyle = {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens['ki-tool-call-inline-gap'],
    padding,
  } as const;
  const summary = (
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
      {badge ? (
        <KiBadge size="sm" tone={tone}>
          {statusText}
        </KiBadge>
      ) : (
        <Text style={{ ...typography['caption-1'], color: stateInk, flexShrink: 1 }}>
          {statusText}
        </Text>
      )}
      {interactive && <KiIcon name={open ? 'chevron-up' : 'chevron-down'} />}
    </GlyphPresentationContext.Provider>
  );

  return (
    <View
      testID={resolved.testID}
      style={{
        direction,
        backgroundColor: tokens['ki-tool-call-bg'],
        borderColor: tokens['ki-tool-call-border'],
        borderWidth: tokens['ki-tool-call-border-width'],
        borderRadius: tokens['ki-tool-call-radius'],
      }}
    >
      {interactive ? (
        <DisclosureAction
          label={summaryLabel}
          expanded={open}
          onExpandedChange={setOpen}
          onActivate={toggle}
          style={summaryStyle}
        >
          {summary}
        </DisclosureAction>
      ) : (
        <View
          {...passiveAccessibility()}
          accessibilityRole="text"
          accessibilityLabel={summaryLabel}
          style={summaryStyle}
        >
          {summary}
        </View>
      )}
      {/* The summary row's padding already separates it from the body. */}
      <DisclosureBody
        open={interactive && open}
        style={{ padding, paddingTop: tokens['ki-layout-spacing-zero'], gap }}
      >
        {payload(localized('inputLabel', resolved.inputLabel), inputContent, true)}
        {payload(localized('outputLabel', resolved.outputLabel), outputContent, true)}
        {showError && payload(localized('errorLabel', resolved.errorLabel), errorContent, false)}
        {showRetry && (
          <KiButton
            size="xs"
            variant="quaternary"
            onClick={() => resolved.onKiToolRetry?.({ name: resolved.name })}
          >
            {localized('retryLabel', resolved.retryLabel)}
          </KiButton>
        )}
      </DisclosureBody>
    </View>
  );
}
