import { ANNOUNCEMENT_WINDOW } from '#kimen-shared/ki-timeline-time';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { announceFeedback } from './feedback-announcement.js';

import { resolveKiTimelineProps } from './generated/ki-timeline.js';
import type { KiTimelineProps } from './generated/ki-timeline.js';
import { useComponentTheme } from './theme-context.js';
import { TimelineContext } from './timeline-context.js';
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

/** Presents the authored feed and announces new activity in batches. */
export function KiTimeline(props: KiTimelineProps): ReactElement {
  const { children, label } = resolveKiTimelineProps(props);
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
    <View accessibilityRole="list" accessibilityLabel={label?.trim()} style={{ direction }}>
      <TimelineContext.Provider value={{ last, register, place }}>
        {children}
      </TimelineContext.Provider>
    </View>
  );
}
