import { orderTimelineItems, parseTimelineDate } from '#kimen-shared/ki-timeline-time';
import { Children, Fragment, isValidElement, useEffect, useMemo, useRef } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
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

interface TimelineEntry {
  key: string;
  node: ReactElement<KiTimelineItemProps>;
  timestamp: number | undefined;
}

function entries(children: ReactNode, scope: readonly (string | null)[] = []): TimelineEntry[] {
  return Children.toArray(children).flatMap((node) => {
    if (!isValidElement<KiTimelineItemProps>(node)) return [];
    const path = [...scope, node.key];
    if (node.type === Fragment) return entries(node.props.children, path);
    if (typeof node.type === 'string' || !timelineRowComponents.has(node.type)) return [];
    return [{ key: JSON.stringify(path), node, timestamp: parseTimelineDate(node.props.datetime) }];
  });
}

function TimelineRow({
  node,
  connect,
  arrivals,
}: {
  node: TimelineEntry['node'];
  connect: boolean;
  arrivals: RefObject<string[]>;
}) {
  const mounted = useRef(false);
  useEffect(() => {
    // This boundary reconciles with the row, including when effects replay.
    if (mounted.current) return;
    mounted.current = true;
    const message = summaryOf(node.props.children).replace(/\s+/gu, ' ').trim();
    if (message) arrivals.current.push(message);
  }, [arrivals, node]);
  return <TimelineConnector.Provider value={connect}>{node}</TimelineConnector.Provider>;
}

/** Orders dated entries and announces new activity in batches. */
export function KiTimeline(props: KiTimelineProps): ReactElement {
  const { children, label, order } = resolveKiTimelineProps(props);
  const { direction } = useComponentTheme('ki-timeline');
  const rows = useMemo(() => orderTimelineItems(entries(children), order), [children, order]);
  const arrivals = useRef<string[]>([]);
  const committed = useRef(false);
  useEffect(() => {
    const message = arrivals.current.join('\n');
    arrivals.current = [];
    // Child mount effects run before this effect, so the first batch is the initial roster.
    if (!committed.current) {
      committed.current = true;
      return;
    }
    if (!message) return;
    if (Platform.OS === 'ios')
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
    else AccessibilityInfo.announceForAccessibility(message);
  }, [rows]);

  return (
    <View accessibilityRole="list" accessibilityLabel={label?.trim()} style={{ direction }}>
      {rows.map(({ node, key }, index) => (
        <TimelineRow key={key} node={node} connect={index < rows.length - 1} arrivals={arrivals} />
      ))}
    </View>
  );
}
