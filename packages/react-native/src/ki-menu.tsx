import { isValidElement } from 'react';
import type { ReactNode } from 'react';

import { resolveAccessibilityProps } from './accessibility-props.js';
import type { NativeAccessibilityProps } from './accessibility-props.js';
import { feedbackText } from './feedback-announcement.js';
import type { KiMenuProps } from './generated/ki-menu.js';
import { resolveKiMenuProps } from './generated/ki-menu.js';
import { markGroupedAnchor } from './grouped-anchor.js';
import { GroupedOverlayTrigger } from './grouped-overlay-trigger.js';
import { useMenuView } from './menu-view.js';
import { isOverlayControl } from './overlay-control.js';

export type { KiMenuProps, KiMenuSelectDetail } from './generated/ki-menu.js';

export function KiMenu(props: KiMenuProps) {
  const resolved = resolveKiMenuProps(props);
  const { anchor } = resolved;
  const control =
    isValidElement<
      NativeAccessibilityProps & {
        label?: string;
        children?: ReactNode;
      }
    >(anchor) && isOverlayControl(anchor.type)
      ? anchor.props
      : undefined;
  const anchorName =
    control &&
    resolveAccessibilityProps(control, control.label ?? feedbackText(control.children)).name;

  return useMenuView(resolved, GroupedOverlayTrigger, anchorName);
}

markGroupedAnchor(KiMenu, 'anchor');
