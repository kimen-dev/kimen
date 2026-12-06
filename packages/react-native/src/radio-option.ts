import { createContext } from 'react';
import type { DirectionalFocus, RecordFocusTarget } from './directional-focus.js';

export const RadioOption = createContext<{
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly select: () => void;
  readonly size: 'sm' | 'md';
  readonly targetKey: string;
  readonly recordTarget: RecordFocusTarget;
  readonly navigation: DirectionalFocus;
} | null>(null);
