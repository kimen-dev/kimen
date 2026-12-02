import { useLayoutEffect } from 'react';

import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { resolveKiMenuItemProps } from './generated/ki-menu-item.js';
import { useOverlayValue } from './overlay-value.js';

export interface MenuRowState {
  type: NonNullable<KiMenuItemProps['type']>;
  group: number;
  checked: boolean;
  setChecked: (checked: boolean) => void;
}

export type RegisterMenuRow = (position: number, row: MenuRowState) => () => void;

/** React reconciles this headless row above the modal, even while the native surface is absent. */
export function MenuRowOwner({
  item,
  group,
  position,
  register,
}: {
  item: KiMenuItemProps;
  group: number;
  position: number;
  register: RegisterMenuRow;
}) {
  const { checked: authored, provided, type } = resolveKiMenuItemProps(item);
  const [checked, setChecked] = useOverlayValue(authored, provided.checked);
  useLayoutEffect(
    () => register(position, { type, group, checked, setChecked }),
    [checked, group, position, register, setChecked, type],
  );
  return null;
}
