import { createContext } from 'react';
import type { RefObject } from 'react';

export type TimelineItemInstance = RefObject<{ y: number | undefined }>;

interface TimelineRegistry {
  last: TimelineItemInstance | undefined;
  register: (row: TimelineItemInstance, summary?: string) => () => void;
  place: (row: TimelineItemInstance, y: number) => void;
}

export const TimelineContext = createContext<TimelineRegistry | null>(null);
