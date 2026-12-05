import { createContext } from 'react';

import type { KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';
import type { OverlayOpenerRef } from './overlay-focus.js';

export const FabMenuSelection = createContext<((detail: KiFabMenuSelectDetail) => void) | null>(
  null,
);

export const FabMenuEntryTarget = createContext<OverlayOpenerRef | undefined>(undefined);
