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

// React escapes a pre-normalized key when Children.toArray wraps it again.
const reactKey = /^\.(?:[0-9a-z]+(?::|\/\.))*(?:\$.*|[0-9a-z]+)$/su;

function hasAuthoredKey(key: string): boolean {
  const leaf = key.slice(key.lastIndexOf(':') + 1);
  const segment = leaf.startsWith('.') ? leaf.slice(1) : leaf;
  const authoredLeaf = segment.startsWith('$');
  if (authoredLeaf) {
    const inner = segment.slice(1).replaceAll('=2', ':').replaceAll('=0', '=');
    if (reactKey.test(inner)) return hasAuthoredKey(inner);
  }
  // Children.map adds a slash-delimited path before the mapped array's key.
  const mapped = key.lastIndexOf('/.');
  return mapped < 0 ? authoredLeaf : hasAuthoredKey(key.slice(mapped + 1));
}

/** Orders dated entries and announces new activity in batches. */
export function KiTimeline(props: KiTimelineProps): ReactElement {
  const { children, label, order } = resolveKiTimelineProps(props);
  const { direction } = useComponentTheme('ki-timeline');
  const rows = useMemo(() => {
    const source = Children.toArray(children).flatMap((node) => {
      if (
        !isValidElement<KiTimelineItemProps>(node) ||
        typeof node.type === 'string' ||
        !timelineRowComponents.has(node.type)
      )
        return [];
      const identity =
        typeof node.key === 'string' && hasAuthoredKey(node.key) ? node.key : undefined;
      return [{ node, identity, timestamp: parseTimelineDate(node.props.datetime) }];
    });
    return orderTimelineItems(source, order);
  }, [children, order]);
  const hasUnkeyedRows = rows.some(({ identity }) => identity === undefined);
  const [roster, setRoster] = useState({ rows, revision: 0 });
  if (hasUnkeyedRows && roster.rows !== rows) {
    // An updated roster cannot inherit disclosure state by position.
    setRoster({ rows, revision: roster.revision + 1 });
  }
  const previous = useRef<{ rows: typeof rows; keys: Set<string> } | undefined>(undefined);
  const warned = useRef(false);
  useEffect(() => {
    const known = previous.current;
    if (known?.rows === rows) return;
    const keys = new Set(
      rows.flatMap(({ identity }) => (identity === undefined ? [] : [identity])),
    );
    previous.current = { rows, keys };
    if (known === undefined) return;
    if (__DEV__ && hasUnkeyedRows && !warned.current) {
      warned.current = true;
      console.warn(
        'KiTimeline live feeds need stable keys for event announcements and disclosure state.',
      );
    }
    const message = rows
      .filter(({ identity }) => identity !== undefined && !known.keys.has(identity))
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
      {rows.map(({ node, identity }, index) => (
        <TimelineConnector.Provider
          key={identity ?? `unkeyed:${String(roster.revision)}:${String(index)}`}
          value={index < rows.length - 1}
        >
          {node}
        </TimelineConnector.Provider>
      ))}
    </View>
  );
}
