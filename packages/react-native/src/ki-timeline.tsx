import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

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
  const pending = useRef(new Map<TimelineItemInstance, string>());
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
    (row: TimelineItemInstance, summary?: string) => {
      rows.current.add(row);
      updateLast();
      if (committed.current && summary) {
        if (pending.current.size === 0) {
          void Promise.resolve().then(() => {
            const message = Array.from(pending.current.values()).join('\n');
            pending.current.clear();
            if (Platform.OS === 'ios')
              AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
            else AccessibilityInfo.announceForAccessibility(message);
          });
        }
        pending.current.set(row, summary);
      }
      return () => {
        rows.current.delete(row);
        updateLast();
      };
    },
    [updateLast],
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
  }, []);

  return (
    <View accessibilityRole="list" accessibilityLabel={label?.trim()} style={{ direction }}>
      <TimelineContext.Provider value={{ last, register, place }}>
        {children}
      </TimelineContext.Provider>
    </View>
  );
}
