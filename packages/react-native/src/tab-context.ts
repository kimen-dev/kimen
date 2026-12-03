import { createContext } from 'react';
import type { KiTabsProps } from './generated/ki-tabs.js';

interface TabPresentation {
  readonly label: string;
  readonly variant: NonNullable<KiTabsProps['variant']>;
  readonly size: NonNullable<KiTabsProps['size']>;
  readonly iconLayout: NonNullable<KiTabsProps['iconLayout']>;
  readonly focusable: boolean;
  readonly selected: boolean;
  readonly onActivate: () => void;
}

export const TabPresentationContext = createContext<TabPresentation | null>(null);
export const TabPanelContext = createContext<{ label: string; visible: boolean } | null>(null);
