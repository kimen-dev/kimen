import { createContext } from 'react';
import type { Context, ReactNode, Ref } from 'react';

import type { KiMenuSelectDetail } from './generated/ki-menu.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

export const MenuActions = createContext<
  ((detail: KiMenuSelectDetail, close: boolean) => void) | null
>(null);
export const MenuRadios = createContext<{
  selected: string | null;
  select: (id: string) => void;
} | null>(null);

export const MenuRow = createContext<{
  checked: boolean;
  select: (checked: boolean) => void;
} | null>(null);

/** Checkable proxy rows reflect the control that owns their activation. */
export const MenuHostChecked = createContext(false);

export const MenuGroupedContent = createContext<ReactNode | undefined>(undefined);
type Entry = Ref<OverlayFocusTarget> | undefined;
export const MenuEntry: Context<Entry> = createContext<Entry>(undefined);
