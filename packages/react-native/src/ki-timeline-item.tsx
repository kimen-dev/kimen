import {
  formatTimelineDate,
  nextTimelineRefresh,
  parseTimelineDate,
} from '#kimen-shared/ki-timeline-time';
import { Children, use, useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { Control } from './control.js';
import { useForegroundClock } from './foreground-clock.js';
import { resolveKiTimelineItemProps } from './generated/ki-timeline-item.js';
import type { KiTimelineItemProps } from './generated/ki-timeline-item.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { nativeContent } from './native-content.js';
import { useComponentTheme } from './theme-context.js';
import { TimelineConnector } from './timeline-context.js';

export type { KiTimelineItemProps } from './generated/ki-timeline-item.js';

function readableTime(datetime: string, timestamp: number, now: number): string {
  try {
    return formatTimelineDate(datetime, timestamp, now);
  } catch {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
      timestamp,
    );
  }
}

/** Presents a dated timeline entry with an optional details disclosure. */
export function KiTimelineItem(props: KiTimelineItemProps): ReactElement {
  const { datetime, tone, iconName, start, children, details, detailsLabel } =
    resolveKiTimelineItemProps(props);
  const { tokens, direction, typography, increasedContrast, boldText } =
    useComponentTheme('ki-timeline');
  const connect = use(TimelineConnector);
  const [expanded, setExpanded] = useState(false);
  const timestamp = parseTimelineDate(datetime);
  const nextDelay = useCallback(
    (now: number) =>
      datetime && timestamp !== undefined
        ? nextTimelineRefresh(datetime, timestamp, now)
        : undefined,
    [datetime, timestamp],
  );
  const now = useForegroundClock(timestamp !== undefined, nextDelay);
  const toned = tone === 'primary' || tone === 'success' || tone === 'warning' || tone === 'danger';
  const fill = toned ? tokens[`ki-timeline-dot-${tone}-bg` as const] : tokens['ki-timeline-dot-bg'];
  const ink = toned ? tokens[`ki-timeline-dot-${tone}-fg` as const] : tokens['ki-timeline-dot-fg'];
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
  const hasDetails = Children.toArray(details).length > 0;
  const hasStart = Children.toArray(start).length > 0;
  const authoredLabel = detailsLabel?.trim();
  const detailName =
    (authoredLabel === '' ? undefined : authoredLabel) ??
    resolveKiTimelineItemProps({}).detailsLabel;
  return (
    <View role="listitem" style={{ direction, flexDirection: 'row', gap }}>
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
            nativeContent(start, contentStyle)
          ) : iconName ? (
            <GlyphPresentationContext.Provider
              value={{ size: tokens['ki-timeline-dot-icon-size'], color: ink }}
            >
              <KiIcon name={iconName} />
            </GlyphPresentationContext.Provider>
          ) : (
            toned && (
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
        {nativeContent(children, contentStyle)}
        {datetime && timestamp !== undefined && (
          <Text
            style={{
              ...typography['caption-2'],
              color: tokens['ki-timeline-time-fg'],
              backgroundColor: tokens['ki-timeline-time-bg'],
            }}
          >
            {readableTime(datetime, timestamp, now)}
          </Text>
        )}
        {hasDetails && (
          <Control
            label={detailName}
            role="button"
            variant="quaternary"
            tone="neutral"
            size="sm"
            disabled={false}
            loading={false}
            loadingLabel=""
            toggle={false}
            selected={false}
            state={{ expanded }}
            onActivate={() => {
              setExpanded(!expanded);
            }}
          >
            {(color) => <Text style={{ ...contentStyle, color, flexShrink: 1 }}>{detailName}</Text>}
          </Control>
        )}
        {hasDetails && expanded && nativeContent(details, contentStyle)}
      </View>
    </View>
  );
}
