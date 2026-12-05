import { getIcon } from '#kimen-shared/icon-registry';
import type { ReactElement } from 'react';
import { iconAccessibilityLabel, isAccessibilityIcon } from './icon-accessibility.js';
import type { KiIconProps } from './ki-icon.js';

export function accessibleIconName(node: ReactElement): string | undefined {
  if (!isAccessibilityIcon(node.type)) return undefined;
  const { name, label } = node.props as KiIconProps;
  return getIcon(name) ? (iconAccessibilityLabel(label) ?? '') : '';
}
