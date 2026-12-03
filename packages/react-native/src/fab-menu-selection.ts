import { createContext } from 'react';
import type { LayoutChangeEvent } from 'react-native';

import type { KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';

export const FabMenuSelection = createContext<((detail: KiFabMenuSelectDetail) => void) | null>(
  null,
);

export const FabMenuFirstActionLayout = createContext<
  ((event: LayoutChangeEvent) => void) | undefined
>(undefined);
