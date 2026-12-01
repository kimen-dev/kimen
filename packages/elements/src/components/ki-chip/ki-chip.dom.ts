import { focusThroughShadow } from '../../utils/shadow-focus.js';

const CHIP_TAG = ['ki', 'chip'].join('-');
const GROUP_TAG = ['ki', 'chip-group'].join('-');

export type KiChipType = 'filter' | 'input' | 'assist';

export function chipType(value: unknown): KiChipType {
  return value === 'input' || value === 'assist' ? value : 'filter';
}

export function parentChipGroup(chip: HTMLElement): HTMLElement | null {
  const parent = chip.parentElement;
  return parent?.localName === GROUP_TAG ? parent : null;
}

export function isChip(element: EventTarget | null): element is HTMLElement {
  return element instanceof HTMLElement && element.localName === CHIP_TAG;
}

export function chipControl(chip: HTMLElement): HTMLElement | null {
  if (chip.hidden || chip.hasAttribute('disabled')) {
    return null;
  }
  return (
    chip.shadowRoot?.querySelector<HTMLElement>('button:not(:disabled), [tabindex="0"]') ?? null
  );
}

/** Move focus from a removed chip or one the owner is about to remove. */
export function focusAfterChipRemoval(
  group: HTMLElement,
  siblings: readonly HTMLElement[],
  index: number,
): void {
  const root = group.getRootNode() as Document | ShadowRoot;
  const focusChip = (chip: HTMLElement): boolean => {
    if (chip.parentElement !== group) return false;
    chipControl(chip)?.focus();
    return root.activeElement === chip;
  };
  if (siblings.slice(index + 1).some(focusChip)) return;
  const field = root.getElementById(group.getAttribute('focus-target') ?? '');
  if (field) {
    focusThroughShadow(field);
    if (root.activeElement === field) return;
  }
  if (!siblings.slice(0, index).reverse().some(focusChip)) {
    group.shadowRoot?.querySelector<HTMLElement>('[part="group"]')?.focus();
  }
}
