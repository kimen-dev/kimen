import { createContext } from 'react';
import type { RefObject } from 'react';
import type { TextInstance } from 'react-native';

export type TimelineItemInstance = RefObject<{
  y: number | undefined;
  announced: boolean;
  registered?: boolean;
  summary: RefObject<TextInstance | null>;
}>;

interface TimelineRegistry {
  last: TimelineItemInstance | undefined;
  register: (row: TimelineItemInstance) => () => void;
  place: (row: TimelineItemInstance, y: number) => void;
}

export const TimelineContext = createContext<TimelineRegistry | null>(null);
