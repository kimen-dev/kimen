import {
  formatTimelineDate,
  nextTimelineRefresh,
  parseTimelineDate,
} from '#kimen-shared/ki-timeline-time';
import { use, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { Control } from './control.js';
import { disclosureActions } from './disclosure-actions.js';
import { useForegroundClock } from './foreground-clock.js';
import { resolveKiTimelineItemProps } from './generated/ki-timeline-item.js';
import type { KiTimelineItemProps } from './generated/ki-timeline-item.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { useComponentTheme } from './theme-context.js';
import { TimelineContext } from './timeline-context.js';
import type { TimelineItemInstance } from './timeline-context.js';

export type { KiTimelineItemProps } from './generated/ki-timeline-item.js';

function readableTime(
  datetime: string,
  timestamp: number,
  now: number | undefined,
): string | undefined {
  try {
    return formatTimelineDate(datetime, timestamp, now);
  } catch {
    // Retry once without relative formatting. A rejected absolute label is empty.
    return now === undefined ? undefined : readableTime(datetime, timestamp, undefined);
  }
}

function hasSlot(value: ReactNode): boolean {
  return value != null && typeof value !== 'boolean' && (!Array.isArray(value) || value.length > 0);
}

function inlineText(value: ReactNode, style: TextStyle): ReactNode {
  return typeof value === 'string' || typeof value === 'number' ? (
    <Text style={style}>{value}</Text>
  ) : (
    value
  );
}

/** Presents a dated timeline entry with an optional details disclosure. */
export function KiTimelineItem(props: KiTimelineItemProps): ReactElement {
  const { datetime, tone, iconName, start, children, details, detailsLabel } =
    resolveKiTimelineItemProps(props);
  const { tokens, direction, typography, increasedContrast, boldText } =
    useComponentTheme('ki-timeline');
  const timeline = use(TimelineContext);
  const register = timeline?.register;
  const announce = timeline?.announce;
  const row: TimelineItemInstance = useRef({ y: undefined, announced: false });
  useLayoutEffect(() => register?.(row), [register]);

  const baseline = useRef<string | undefined>(undefined);
  const text =
    typeof children === 'string' || typeof children === 'number' ? String(children) : undefined;
  const reportSummary = useCallback(
    (value: string) => {
      const summary = value.replace(/\s+/gu, ' ').trim();
      const previous = baseline.current;
      baseline.current = summary;
      if (!row.current.initial || (previous !== undefined && previous !== summary)) {
        announce?.(row, summary);
      }
    },
    [announce],
  );
  useLayoutEffect(() => {
    // A replacement prop can belong to a row React kept by position.
    baseline.current = undefined;
    if (text !== undefined) reportSummary(text);
  }, [children, text, reportSummary]);
  const connect = timeline && timeline.last !== row;
  const [expanded, setExpanded] = useState(false);
  const timestamp = parseTimelineDate(datetime);
  const nextDelay = useCallback(
    (now: number) =>
      timestamp === undefined ? undefined : nextTimelineRefresh(datetime ?? '', timestamp, now),
    [datetime, timestamp],
  );
  const relative = typeof Intl.RelativeTimeFormat === 'function';
  const now = useForegroundClock(relative && timestamp !== undefined, nextDelay);
  const timeLabel =
    datetime && timestamp !== undefined
      ? readableTime(datetime, timestamp, relative ? now : undefined)
      : undefined;
  const toneFill = tone === 'neutral' ? undefined : tokens[`ki-timeline-dot-${tone}-bg`];
  const fill = toneFill ?? tokens['ki-timeline-dot-bg'];
  const toneInk = tone === 'neutral' ? undefined : tokens[`ki-timeline-dot-${tone}-fg`];
  const ink = toneInk ?? tokens['ki-timeline-dot-fg'];
  const marker = tokens['ki-timeline-dot-size'];
  const radius = tokens['ki-timeline-dot-radius'];
  const line = tokens['ki-timeline-line-width'];
  const dot = tokens['ki-layout-spacing-md'];
  const gap = tokens['ki-timeline-gap'];
  const zero = tokens['ki-layout-spacing-zero'];
  const contentStyle = {
    ...typography['body-1'],
    color: tokens['ki-timeline-item-fg'],
    fontWeight:
      tokens[boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-normal'],
  };
  const hasDetails = hasSlot(details);
  const hasStart = hasSlot(start);
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- Blank labels use the contract default.
  const detailName = detailsLabel?.trim() || resolveKiTimelineItemProps({}).detailsLabel;
  return (
    <View
      role="listitem"
      onLayout={
        timeline
          ? ({ nativeEvent }) => {
              timeline.place(row, nativeEvent.layout.y);
            }
          : undefined
      }
      style={{ direction, flexDirection: 'row', gap }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ width: marker }}
      >
        {connect && (
          <View
            style={{
              position: 'absolute',
              top: marker / 2,
              bottom: zero,
              start: (marker - line) / 2,
              borderStartWidth: line,
              borderStartColor: tokens['ki-timeline-line'],
            }}
          />
        )}
        <View
          style={{
            width: marker,
            height: marker,
            borderRadius: radius,
            backgroundColor: fill,
            borderWidth: increasedContrast ? line : zero,
            borderColor: ink,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {hasStart ? (
            inlineText(start, contentStyle)
          ) : iconName ? (
            <GlyphPresentationContext.Provider
              value={{ size: tokens['ki-timeline-dot-icon-size'], color: ink }}
            >
              <KiIcon name={iconName} />
            </GlyphPresentationContext.Provider>
          ) : (
            toneFill !== undefined && (
              <View
                style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: ink }}
              />
            )
          )}
        </View>
      </View>
      <View
        style={{
          flex: 1,
          gap: tokens['ki-layout-spacing-xs'],
          paddingBottom: connect ? gap : undefined,
        }}
      >
        {hasSlot(children) && (
          <Text
            style={contentStyle}
            onTextLayout={
              announce && text === undefined
                ? ({ nativeEvent }) => {
                    reportSummary(nativeEvent.lines.map(({ text }) => text).join(''));
                  }
                : undefined
            }
          >
            {children}
          </Text>
        )}
        {timeLabel && (
          <Text
            style={{
              ...typography['caption-2'],
              color: tokens['ki-timeline-time-fg'],
              backgroundColor: tokens['ki-timeline-time-bg'],
            }}
          >
            {timeLabel}
          </Text>
        )}
        {hasDetails && (
          <Control
            label={detailName}
            role="button"
            variant="quaternary"
            tone="neutral"
            size="sm"
            state={{ expanded }}
            disclosure={disclosureActions(expanded, false, setExpanded)}
            onActivate={() => {
              setExpanded((open) => !open);
            }}
          >
            {(color) => <Text style={{ ...contentStyle, color, flexShrink: 1 }}>{detailName}</Text>}
          </Control>
        )}
        {hasDetails && expanded && inlineText(details, contentStyle)}
      </View>
    </View>
  );
}
