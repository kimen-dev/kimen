import { createContext } from 'react';
import type { ReactElement, RefObject } from 'react';

import type { KiTimelineItemProps } from './generated/ki-timeline-item.js';

export type TimelineItemInstance = RefObject<{
  y: number | undefined;
  announced: boolean;
  registered?: boolean;
  summary: () => string;
}>;

interface TimelineRegistry {
  last: TimelineItemInstance | undefined;
  register: (row: TimelineItemInstance) => () => void;
  place: (row: TimelineItemInstance, y: number) => void;
}

export const TimelineContext = createContext<TimelineRegistry | null>(null);

// A type marker avoids pulling the item and its disclosure dependencies into
// the standalone timeline entry.
const timelineItemTypes = new WeakSet();

export function registerTimelineItemType(type: object): void {
  timelineItemTypes.add(type);
}

export function isTimelineItem(
  element: ReactElement,
): element is ReactElement<KiTimelineItemProps> {
  const { type } = element;
  return typeof type === 'function' && timelineItemTypes.has(type);
}
