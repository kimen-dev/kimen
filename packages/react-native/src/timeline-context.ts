import { createContext } from 'react';
import type { ComponentType, ReactElement } from 'react';
import type { KiTimelineItemProps } from './generated/ki-timeline-item.js';

export type TimelineSourceItem = KiTimelineItemProps & { timelinePosition?: number };

export interface TimelinePresentationProps {
  item: TimelineSourceItem;
  render: (connect?: boolean) => ReactElement;
}

/** Outside a timeline the row paints itself and has no connector. */
export const TimelinePresentation = createContext<ComponentType<TimelinePresentationProps>>(
  ({ render }) => render(),
);

// The timeline entry can recognize items without bundling the item renderer.
export const timelineRowComponents = new WeakSet();
