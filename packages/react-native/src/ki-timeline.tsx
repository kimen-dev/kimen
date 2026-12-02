import { orderTimelineItems, parseTimelineDate } from '#kimen-shared/ki-timeline-time';
import {
  Children,
  Fragment,
  cloneElement,
  createContext,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

import { resolveKiTimelineProps } from './generated/ki-timeline.js';
import type { KiTimelineProps } from './generated/ki-timeline.js';
import { useComponentTheme } from './theme-context.js';
import { TimelinePresentation, timelineRowComponents } from './timeline-context.js';
import type { TimelinePresentationProps, TimelineSourceItem } from './timeline-context.js';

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

function timelineChildren(children: ReactNode, source: { position: number }): ReactNode {
  // Retain every group, slot and key in the authored tree for React reconciliation.
  if (children && typeof children === 'object' && Symbol.iterator in children) {
    return Array.from(children, (child) => timelineChildren(child, source));
  }
  if (!isValidElement<TimelineSourceItem>(children)) return null;
  if (children.type === Fragment) {
    return cloneElement(children, undefined, timelineChildren(children.props.children, source));
  }
  if (typeof children.type === 'string' || !timelineRowComponents.has(children.type)) return null;
  return cloneElement(children, { timelinePosition: source.position++ });
}

interface TimelineRow extends TimelinePresentationProps {
  initial: boolean;
}

const TimelineRegistry = createContext<
  (id: string, row?: TimelinePresentationProps, initial?: boolean) => boolean
>(() => false);

function RegisteredRow(row: TimelinePresentationProps) {
  const update = use(TimelineRegistry);
  const id = useId();
  const initial = useRef<boolean | undefined>(undefined);
  useLayoutEffect(() => {
    // Registration updates the projection. Disclosure stays with the authored row.
    initial.current = update(id, row, initial.current);
  }, [id, row, update]);
  useLayoutEffect(
    () => () => {
      update(id);
    },
    [id, update],
  );
  return null;
}

/** Orders dated entries and announces new activity in batches. */
export function KiTimeline(props: KiTimelineProps): ReactElement {
  const { children, label, order } = resolveKiTimelineProps(props);
  const { direction } = useComponentTheme('ki-timeline');
  const tree = useMemo(() => timelineChildren(children, { position: 0 }), [children]);
  const [rows, setRows] = useState<ReadonlyMap<string, TimelineRow>>(() => new Map());
  const firstCommit = useRef(true);
  const update = useCallback(
    (id: string, row?: TimelinePresentationProps, initial = firstCommit.current) => {
      setRows((previous) => {
        const next = new Map(previous);
        if (row) next.set(id, { ...row, initial });
        else next.delete(id);
        return next;
      });
      return initial;
    },
    [],
  );
  useLayoutEffect(() => {
    firstCommit.current = false;
  }, []);

  const ordered = useMemo(() => {
    const source = Array.from(rows, ([id, row]) => ({
      id,
      ...row,
      timestamp: parseTimelineDate(row.item.datetime),
    })).sort((a, b) => (a.item.timelinePosition ?? 0) - (b.item.timelinePosition ?? 0));
    return orderTimelineItems(source, order);
  }, [rows, order]);
  const known = useRef(rows);
  useEffect(() => {
    const previous = known.current;
    if (previous === rows) return;
    known.current = rows;
    const message = ordered
      .filter(({ id, initial }) => !initial && !previous.has(id))
      .map(({ item }) => summaryOf(item.children).replace(/\s+/gu, ' ').trim())
      .filter(Boolean)
      .join('\n');
    if (!message) return;
    if (Platform.OS === 'ios')
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
    else AccessibilityInfo.announceForAccessibility(message);
  }, [ordered, rows]);

  return (
    <View accessibilityRole="list" accessibilityLabel={label?.trim()} style={{ direction }}>
      <TimelineRegistry.Provider value={update}>
        <TimelinePresentation.Provider value={RegisteredRow}>{tree}</TimelinePresentation.Provider>
      </TimelineRegistry.Provider>
      {ordered.map(({ id, render }, index) => (
        <Fragment key={id}>{render(index < ordered.length - 1)}</Fragment>
      ))}
    </View>
  );
}
