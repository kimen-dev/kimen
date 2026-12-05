import { useCompositeSheet } from './composite-sheet-frame.js';
import type { CompositeSheetProps } from './composite-sheet-frame.js';
import { CompositeSheetPanel } from './composite-sheet-panel.js';

export function CompositeSheet(props: CompositeSheetProps) {
  return useCompositeSheet(props, CompositeSheetPanel);
}
