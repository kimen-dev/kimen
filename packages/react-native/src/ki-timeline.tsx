import {
  ANNOUNCEMENT_WINDOW,
  orderTimelineItems,
  parseTimelineDate,
} from '#kimen-shared/ki-timeline-time';
import {
  cloneElement,
  Fragment,
  isValidElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';

import { authoredChildKey } from './authored-child-key.js';
import { announceFeedback, feedbackText } from './feedback-announcement.js';

import { resolveKiTimelineProps } from './generated/ki-timeline.js';
import type { KiTimelineItemProps } from './generated/ki-timeline-item.js';
import type { KiTimelineProps } from './generated/ki-timeline.js';
import { useComponentTheme } from './theme-context.js';
import { isTimelineItem, TimelineContext } from './timeline-context.js';
import type { TimelineItemInstance } from './timeline-context.js';

export type { KiTimelineProps } from './generated/ki-timeline.js';

// React Native provides this clock independently of the TypeScript DOM library.
declare const performance: { now(): number };

interface AnnouncementBatch {
  readonly rows: Set<TimelineItemInstance>;
  readonly deadline: number;
  timer?: ReturnType<typeof setTimeout>;
}

function layoutOrder(rows: ReadonlySet<TimelineItemInstance>): TimelineItemInstance[] {
  const visible = Array.from(rows);
  // A boundary can reveal a row above siblings that registered earlier.
  if (visible.every(({ current }) => current.y !== undefined)) {
    visible.sort((a, b) => (a.current.y ?? 0) - (b.current.y ?? 0));
  }
  return visible;
}

function rowIn(node: ReactNode): ReactElement<KiTimelineItemProps> | undefined {
  if (!isValidElement<{ children?: ReactNode }>(node)) return undefined;
  if (isTimelineItem(node)) return node;
  return node.type === Fragment ? rowIn(node.props.children) : undefined;
}

function fragmentRows(element: ReactElement): readonly ReactNode[] | undefined {
  if (
    !isValidElement<{ children?: ReactNode; ref?: unknown }>(element) ||
    element.type !== Fragment ||
    element.props.ref != null
  )
    return undefined;
  const { children } = element.props;
  if (Array.isArray(children)) return children as readonly ReactNode[];
  const row = rowIn(children);
  // Give an explicit row key its group scope before the group grows.
  return row && authoredChildKey(row.key) !== undefined ? [children] : undefined;
}

function collectRows(
  children: readonly ReactNode[],
  scope: readonly string[],
): { child: ReactNode; scope: readonly string[] }[] {
  return children.flatMap((child, index) => {
    if (Array.isArray(child)) {
      return collectRows(child as readonly ReactNode[], [...scope, String(index)]);
    }
    if (isValidElement(child)) {
      const nested = fragmentRows(child);
      if (nested)
        return collectRows(nested, [...scope, authoredChildKey(child.key) ?? String(index)]);
    }
    return [{ child, scope }];
  });
}

function orderRows(children: ReactNode, order: NonNullable<KiTimelineProps['order']>): ReactNode {
  if (!Array.isArray(children)) {
    if (isValidElement(children) && isTimelineItem(children)) return orderRows([children], order);
    if (isValidElement<{ children?: ReactNode }>(children) && children.type === Fragment) {
      return cloneElement(children, {}, orderRows(children.props.children, order));
    }
    // React owns opaque components, Suspense, Activity and thenables.
    return children;
  }

  const occurrences = new Map<string, number>();
  const entries = collectRows(children as readonly ReactNode[], []).map(
    ({ child, scope }, index) => {
      const row = rowIn(child);
      if (!isValidElement(child)) return { child };
      const authored = authoredChildKey(child.key);
      const scoped = (key: string) => (scope.length ? JSON.stringify([...scope, key]) : key);
      if (!row) {
        const nested = orderRows(child, order);
        return {
          child:
            scope.length && isValidElement(nested)
              ? cloneElement(nested, { key: scoped(authored ?? `.opaque:${String(index)}`) })
              : nested,
        };
      }
      const { datetime, children: summary, detailsLabel } = row.props;
      const timestamp = parseTimelineDate(datetime);
      if (authored !== undefined) {
        return {
          child: scope.length ? cloneElement(child, { key: scoped(authored) }) : child,
          timestamp,
          row: true,
        };
      }
      const identity = JSON.stringify([timestamp, feedbackText(summary), detailsLabel]);
      const occurrence = occurrences.get(identity) ?? 0;
      occurrences.set(identity, occurrence + 1);
      const key = `timeline:${identity}:${String(occurrence)}`;
      return { child: cloneElement(child, { key }), timestamp, row: true };
    },
  );
  const sorted = orderTimelineItems(
    entries.flatMap((entry) =>
      entry.row ? [{ child: entry.child, timestamp: entry.timestamp }] : [],
    ),
    order,
  );
  let index = 0;
  return entries.map((entry) => (entry.row ? sorted[index++]?.child : entry.child));
}

/** Presents the authored feed and announces new activity in batches. */
export function KiTimeline(props: KiTimelineProps): ReactElement {
  const { children, label, order, testID } = resolveKiTimelineProps(props);
  const { direction } = useComponentTheme('ki-timeline');
  const rows = useRef(new Set<TimelineItemInstance>());
  const pending = useRef<AnnouncementBatch | undefined>(undefined);
  const committed = useRef(false);
  const [last, setLast] = useState<TimelineItemInstance>();

  const updateLast = useCallback(() => {
    setLast(layoutOrder(rows.current).at(-1));
  }, []);

  const flush = useCallback(() => {
    const batch = pending.current;
    pending.current = undefined;
    const ready = layoutOrder(rows.current).flatMap((item) => {
      if (!batch?.rows.has(item) || item.current.announced) return [];
      const text = item.current.summary().replace(/\s+/gu, ' ').trim();
      return text ? [{ item, text }] : [];
    });
    if (ready.length === 0) return;
    announceFeedback(ready.map(({ text }) => text).join('\n'), false);
    for (const { item } of ready) item.current.announced = true;
  }, []);

  const register = useCallback(
    (row: TimelineItemInstance) => {
      if (!row.current.registered) {
        row.current.registered = true;
        if (committed.current) {
          const batch = (pending.current ??= {
            rows: new Set(),
            deadline: performance.now() + ANNOUNCEMENT_WINDOW,
            timer: setTimeout(flush, ANNOUNCEMENT_WINDOW),
          });
          batch.rows.add(row);
        }
      }
      rows.current.add(row);
      updateLast();
      return () => {
        // Preserve the window through effect replay. Flush checks current membership.
        rows.current.delete(row);
        updateLast();
      };
    },
    [flush, updateLast],
  );

  const place = useCallback(
    (row: TimelineItemInstance, y: number) => {
      if (row.current.y === y) return;
      row.current.y = y;
      updateLast();
    },
    [updateLast],
  );

  useLayoutEffect(() => {
    committed.current = true;
    const batch = pending.current;
    // A retained Activity resumes its batch at the original deadline.
    if (batch && batch.timer === undefined) {
      batch.timer = setTimeout(flush, Math.max(0, batch.deadline - performance.now()));
    }
    return () => {
      const batch = pending.current;
      if (batch) {
        clearTimeout(batch.timer);
        delete batch.timer;
      }
    };
  }, [flush]);

  return (
    <View
      testID={testID}
      accessibilityRole="list"
      accessibilityLabel={label?.trim()}
      style={{ direction }}
    >
      <TimelineContext.Provider value={{ last, register, place }}>
        {orderRows(children, order)}
      </TimelineContext.Provider>
    </View>
  );
}
