import { orderTimelineItems, parseTimelineDate } from '#kimen-shared/ki-timeline-time';
import { Children, isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

import { resolveKiTimelineProps } from './generated/ki-timeline.js';
import type { KiTimelineProps } from './generated/ki-timeline.js';
import type { KiTimelineItemProps } from './ki-timeline-item.js';
import { useComponentTheme } from './theme-context.js';
import { TimelineConnector, timelineRowComponents } from './timeline-context.js';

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
  const rows = useMemo(() => {
    const source: { node: ReactElement<KiTimelineItemProps>; timestamp: number | undefined }[] = [];
    // forEach preserves the author's key, including null for an unkeyed row.
    Children.forEach(children, (node) => {
      if (
        isValidElement<KiTimelineItemProps>(node) &&
        typeof node.type !== 'string' &&
        timelineRowComponents.has(node.type)
      )
        source.push({ node, timestamp: parseTimelineDate(node.props.datetime) });
    });
    return orderTimelineItems(source, order);
  }, [children, order]);
  const hasUnkeyedRows = rows.some(({ node }) => node.key === null);
  const [roster, setRoster] = useState({ rows, revision: 0 });
  if (hasUnkeyedRows && roster.rows !== rows) {
    // An updated roster cannot inherit disclosure state by position.
    setRoster({ rows, revision: roster.revision + 1 });
  }
  const previous = useRef<{ rows: typeof rows; keys: Set<React.Key> } | undefined>(undefined);
  const warned = useRef(false);
  useEffect(() => {
    const known = previous.current;
    if (known?.rows === rows) return;
    const keys = new Set(rows.flatMap(({ node }) => (node.key === null ? [] : [node.key])));
    previous.current = { rows, keys };
    if (known === undefined) return;
    if (__DEV__ && hasUnkeyedRows && !warned.current) {
      warned.current = true;
      console.warn(
        'KiTimeline live feeds need stable keys for event announcements and disclosure state.',
      );
    }
    const message = rows
      .filter(({ node }) => node.key !== null && !known.keys.has(node.key))
      .map(({ node }) => summaryOf(node.props.children).replace(/\s+/gu, ' ').trim())
      .filter(Boolean)
      .join('\n');
    if (!message) return;
    if (Platform.OS === 'ios')
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
    else AccessibilityInfo.announceForAccessibility(message);
  }, [hasUnkeyedRows, rows]);

  return (
    <View accessibilityRole="list" accessibilityLabel={label?.trim()} style={{ direction }}>
      {rows.map(({ node }, index) => (
        <TimelineConnector.Provider
          key={
            node.key === null
              ? `unkeyed:${String(roster.revision)}:${String(index)}`
              : `authored:${node.key}`
          }
          value={index < rows.length - 1}
        >
          {node}
        </TimelineConnector.Provider>
      ))}
    </View>
  );
}
