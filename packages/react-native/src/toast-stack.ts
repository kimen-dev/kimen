import { createContext } from 'react';
import type { OverlayFocusTarget } from './overlay-focus.js';

interface ToastStackState {
  held: boolean;
  onFocus: (focused: boolean) => void;
  onEngage: (engaged: boolean) => void;
  onDismissFocused: () => void;
  registerDismiss: (target: OverlayFocusTarget | null) => void;
}

export const ToastStack = createContext<ToastStackState | null>(null);
