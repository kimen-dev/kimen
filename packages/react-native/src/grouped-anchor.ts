import { createContext } from 'react';
import type { ReactElement } from 'react';

import type { GroupedPresentation } from './grouped-control.js';

export const GroupedAnchorPresentation = createContext<{
  anchor: ReactElement;
  presentation: GroupedPresentation;
} | null>(null);

type GroupedAnchor = 'anchor' | 'children';
const groupedAnchors = new WeakMap<object, GroupedAnchor>();

export function markGroupedAnchor(component: object, slot: GroupedAnchor): void {
  groupedAnchors.set(component, slot);
}

export function groupedAnchorSlot(component: unknown): GroupedAnchor | undefined {
  return typeof component === 'function' ? groupedAnchors.get(component) : undefined;
}
