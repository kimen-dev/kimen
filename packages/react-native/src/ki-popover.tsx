import type { KiPopoverProps } from './generated/ki-popover.js';
import { resolveKiPopoverProps } from './generated/ki-popover.js';
import { usePopoverView } from './popover-view.js';

export type { KiPopoverProps } from './generated/ki-popover.js';

export function KiPopover(props: KiPopoverProps) {
  const resolved = resolveKiPopoverProps(props);
  return usePopoverView(resolved);
}
