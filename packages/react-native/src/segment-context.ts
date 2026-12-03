import { createContext } from 'react';
import type { KiSegmentedControlProps } from './generated/ki-segmented-control.js';

interface SegmentContext {
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly fullWidth: boolean;
  readonly size: NonNullable<KiSegmentedControlProps['size']>;
  readonly activate: () => void;
}

export const SegmentItemContext = createContext<SegmentContext | null>(null);
