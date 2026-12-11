import { resolveKiOptionGroupProps } from './generated/ki-option-group.js';
import type { KiOptionGroupProps } from './generated/ki-option-group.js';
import { markKind, optionGroupKind } from './list-kinds.js';

export type { KiOptionGroupProps } from './generated/ki-option-group.js';

/**
 * Names a group of options. Like `KiOption`, it is data: the owning
 * `KiSelect` paints the heading and the rows, so the element renders nothing.
 */
export function KiOptionGroup(props: KiOptionGroupProps): null {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- The group is data: the select reads it.
  const options = resolveKiOptionGroupProps(props);
  return null;
}

markKind(KiOptionGroup, optionGroupKind);
