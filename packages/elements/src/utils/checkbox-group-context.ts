import { isServer } from './is-server';

/** Internal coordination between two independently form-associated elements. */
export interface CheckboxGroupContext {
  disabled: boolean;
  /** Whether the group submits the selection; if not, each option submits its own. */
  named(): boolean;
  optionChanged(option: HTMLElement): void;
}

export const checkboxGroups = new WeakMap<HTMLElement, CheckboxGroupContext>();
export const checkboxGroupOptions = new WeakMap<Element, () => void>();
export const serverCheckboxOwners = new WeakMap<Element, CheckboxGroupContext>();

/** Only direct children in the default slot belong to a checkbox group. */
export function checkboxGroupFor(option: HTMLElement): CheckboxGroupContext | undefined {
  if (isServer) return serverCheckboxOwners.get(option);
  const parent = option.parentElement;
  return parent && option.slot === '' ? checkboxGroups.get(parent) : undefined;
}
