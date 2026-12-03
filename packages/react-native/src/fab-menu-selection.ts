import { createContext } from 'react';

import type { KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';

export const FabMenuSelection = createContext<((detail: KiFabMenuSelectDetail) => void) | null>(
  null,
);
