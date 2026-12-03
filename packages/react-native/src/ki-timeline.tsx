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

/** Presents the authored feed and announces new activity in batches. */
export function KiTimeline(props: KiTimelineProps): ReactElement {
  const { children, label } = resolveKiTimelineProps(props);
  const { direction } = useComponentTheme('ki-timeline');
  const rows = useRef(new Set<TimelineItemInstance>());
  const pending = useRef(new Set<TimelineItemInstance>());
  const scheduled = useRef(false);
  const committed = useRef(false);
  const [last, setLast] = useState<TimelineItemInstance>();

  const updateLast = useCallback(() => {
    const visible = Array.from(rows.current);
    // Layout can disagree with mount order when a boundary reveals a row above its siblings.
    if (visible.every(({ current }) => current.y !== undefined)) {
      visible.sort((a, b) => (a.current.y ?? 0) - (b.current.y ?? 0));
    }
    setLast(visible.at(-1));
  }, []);

  const register = useCallback(
    (row: TimelineItemInstance) => {
      if (!row.current.registered) {
        row.current.registered = true;
        if (committed.current) pending.current.add(row);
      }
      rows.current.add(row);
      updateLast();
      return () => {
        rows.current.delete(row);
        updateLast();
      };
    },
    [updateLast],
  );

  const announce = useCallback((row: TimelineItemInstance, summary: string) => {
    row.current.summary = summary;
    if (!pending.current.has(row) || scheduled.current) return;
    scheduled.current = true;
    void Promise.resolve().then(() => {
      scheduled.current = false;
      const ready = Array.from(pending.current).flatMap((item) => {
        if (rows.current.has(item) && item.current.summary === undefined) return [];
        pending.current.delete(item);
        const text = item.current.summary?.replace(/\s+/gu, ' ').trim();
        return rows.current.has(item) && text ? [{ item, text }] : [];
      });
      if (ready.length === 0) return;
      announceFeedback(ready.map(({ text }) => text).join('\n'), false);
      for (const { item } of ready) item.current.announced = true;
    });
  }, []);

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
  }, []);

  return (
    <View accessibilityRole="list" accessibilityLabel={label?.trim()} style={{ direction }}>
      <TimelineContext.Provider value={{ last, register, announce, place }}>
        {children}
      </TimelineContext.Provider>
    </View>
  );
}
