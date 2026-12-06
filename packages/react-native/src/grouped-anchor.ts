import { createContext } from 'react';
import type { ReactElement, ReactNode } from 'react';

import type { GroupedPresentation } from './grouped-control.js';

export const GroupedAnchorPresentation = createContext<{
  anchor: ReactElement;
  presentation: GroupedPresentation;
} | null>(null);

type GroupedAnchor = 'anchor' | 'children' | 'for';
export type GroupedAnchorProps = Partial<Record<GroupedAnchor, ReactNode>>;

type SlotResolver = (props: GroupedAnchorProps) => GroupedAnchor;
const groupedAnchors = new WeakMap<object, GroupedAnchor | SlotResolver>();

export function markGroupedAnchor(component: object, slot: GroupedAnchor | SlotResolver): void {
  groupedAnchors.set(component, slot);
}

export function groupedAnchorSlot(
  component: unknown,
  props: GroupedAnchorProps,
): GroupedAnchor | undefined {
  const slot = typeof component === 'function' ? groupedAnchors.get(component) : undefined;
  return typeof slot === 'function' ? slot(props) : slot;
}
