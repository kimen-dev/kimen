import { CompositeSheet } from './composite-sheet.js';
import { useMenuSurface } from './menu-surface-state.js';
import type { MenuSurfaceProps } from './menu-surface-state.js';

export function MenuSurface(props: MenuSurfaceProps) {
  return useMenuSurface(props, CompositeSheet);
}
