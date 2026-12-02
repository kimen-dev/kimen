import { createContext } from 'react';

export const RadioOption = createContext<{
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly select: () => void;
  readonly size: 'sm' | 'md';
} | null>(null);
