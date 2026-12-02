import { createContext } from 'react';

/** Whether a timeline item has a following row to connect to. */
export const TimelineConnector = createContext(false);

// The timeline entry can recognize items without bundling the item renderer.
export const timelineRowComponents = new WeakSet();
