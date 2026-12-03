import { createContext } from 'react';

export const MobileNavRoute = createContext<((href: string) => void) | undefined>(undefined);
