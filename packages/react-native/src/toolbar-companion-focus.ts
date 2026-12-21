import { createContext } from 'react';

/** Reports the independent companion control's native focus to its toolbar. */
export const ToolbarCompanionFocus = createContext<
  ((identity: string, focused: boolean) => void) | null
>(null);
