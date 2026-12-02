import { createContext } from 'react';

interface ToastStackState {
  held: boolean;
  onFocus: (focused: boolean) => void;
  onEngage: (engaged: boolean) => void;
}

export const ToastStack = createContext<ToastStackState | null>(null);
