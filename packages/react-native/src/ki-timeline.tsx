import { orderTimelineItems, parseTimelineDate } from '#kimen-shared/ki-timeline-time';
import { Children, isValidElement, useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

import { resolveKiTimelineProps } from './generated/ki-timeline.js';
import type { KiTimelineProps } from './generated/ki-timeline.js';
import { KiTimelineItem } from './ki-timeline-item.js';
import type { KiTimelineItemProps } from './ki-timeline-item.js';
import { useComponentTheme } from './theme-context.js';
import { TimelineConnector } from './timeline-context.js';

export type { KiTimelineProps } from './generated/ki-timeline.js';

function summaryOf(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number') return String(child);
      if (isValidElement<{ children?: ReactNode }>(child)) return summaryOf(child.props.children);
      return '';
    })
    .join('');
}

/** Orders dated entries and announces new activity in batches. */
export function KiTimeline(props: KiTimelineProps): ReactElement {
  const { children, label, order } = resolveKiTimelineProps(props);
  const { direction } = useComponentTheme('ki-timeline');
  const rows = orderTimelineItems(
    Children.toArray(children).flatMap((node) =>
      isValidElement<KiTimelineItemProps>(node) && node.type === KiTimelineItem
        ? [{ node, timestamp: parseTimelineDate(node.props.datetime) }]
        : [],
    ),
    order,
  );
  const previous = useRef<Set<React.Key | null> | undefined>(undefined);
  useEffect(() => {
    const current = new Set(rows.map(({ node }) => node.key));
    const known = previous.current;
    previous.current = current;
    if (known === undefined) return;
    const message = rows
      .filter(({ node }) => !known.has(node.key))
      .map(({ node }) => summaryOf(node.props.children).replace(/\s+/gu, ' ').trim())
      .filter(Boolean)
      .join('\n');
    if (!message) return;
    if (Platform.OS === 'ios')
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
    else AccessibilityInfo.announceForAccessibility(message);
  }, [rows]);

  return (
    <View accessibilityRole="list" accessibilityLabel={label?.trim()} style={{ direction }}>
      {rows.map(({ node }, index) => (
        <TimelineConnector.Provider key={node.key} value={index < rows.length - 1}>
          {node}
        </TimelineConnector.Provider>
      ))}
    </View>
  );
}
