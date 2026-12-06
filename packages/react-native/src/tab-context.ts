import { createContext } from 'react';
import type { Ref } from 'react';
import type { DirectionalFocus, RecordFocusTarget } from './directional-focus.js';
import type { KiTabsProps } from './generated/ki-tabs.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

interface TabPresentation {
  readonly label: string;
  readonly variant: NonNullable<KiTabsProps['variant']>;
  readonly size: NonNullable<KiTabsProps['size']>;
  readonly iconLayout: NonNullable<KiTabsProps['iconLayout']>;
  readonly focusable: boolean;
  readonly selected: boolean;
  readonly onActivate: () => void;
  readonly targetKey: string;
  readonly recordTarget: RecordFocusTarget;
  readonly navigation: DirectionalFocus;
}

export const TabPresentationContext = createContext<TabPresentation | null>(null);
export const TabPanelContext = createContext<{
  label: string;
  visible: boolean;
  focusRef: Ref<OverlayFocusTarget>;
} | null>(null);
