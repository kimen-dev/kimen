import type { ReactElement } from 'react';

import { KiPopover } from './ki-popover.js';
import type { KiPopoverProps } from './ki-popover.js';

export interface PopoverPresentation {
  /** Updates disclosure state when this is still the latest presentation. */
  onClosed?: () => void;
}

/** Internal Popover entry point for composites that own disclosure state. */
export const DisclosurePopover: (props: KiPopoverProps & PopoverPresentation) => ReactElement =
  KiPopover;
