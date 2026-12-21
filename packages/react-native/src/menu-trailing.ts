import { createContext } from 'react';
import type { ReactNode } from 'react';

/** Optional internal trailing affordance for a composite menu row. */
export const MenuTrailing = createContext<ReactNode>(null);
