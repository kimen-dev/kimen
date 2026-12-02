import { createContext } from 'react';
import type { Context, ReactNode, Ref } from 'react';

import type { KiMenuSelectDetail } from './generated/ki-menu.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

interface Option {
  value: string;
  authored: boolean | undefined;
}

export interface CheckedAction {
  value: string;
  authored: boolean | undefined;
  checked: boolean;
}

export const MenuActions = createContext<{
  report: (detail: KiMenuSelectDetail, close: boolean) => void;
  checked: ReadonlyMap<string, CheckedAction>;
  remember: (actions: CheckedAction[]) => void;
} | null>(null);
export const MenuRadios = createContext<{
  selected: string | null;
  select: (id: string) => void;
  options: Option[];
} | null>(null);
export const MenuGroupedContent = createContext<ReactNode | undefined>(undefined);
type Entry = Ref<OverlayFocusTarget> | undefined;
export const MenuEntry: Context<Entry> = createContext<Entry>(undefined);

export function menuRadioOption(props: KiMenuItemProps): Option[] {
  return props.type === 'radio' && props.value
    ? [{ value: props.value, authored: props.checked }]
    : [];
}
