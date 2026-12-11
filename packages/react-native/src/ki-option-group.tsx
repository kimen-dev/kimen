import { resolveKiOptionGroupProps } from './generated/ki-option-group.js';
import type { KiOptionGroupProps } from './generated/ki-option-group.js';

export type { KiOptionGroupProps } from './generated/ki-option-group.js';

/**
 * Names a group of options. Like `KiOption`, it is data: the owning
 * `KiSelect` paints the heading and the rows, so the element renders nothing.
 */
export function KiOptionGroup(props: KiOptionGroupProps): null {
  resolveKiOptionGroupProps(props);
  return null;
}
