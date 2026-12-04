// Stencil's bundled DOM types predate ARIA element reflection.
export function supportsAriaControls(
  control: HTMLElement,
): control is HTMLElement & { ariaControlsElements: readonly Element[] | null } {
  return 'ariaControlsElements' in control;
}

export const buttonPopupOwners = new WeakMap<HTMLElement, HTMLElement>();
export const buttonDisclosureRefresh = new WeakMap<HTMLElement, () => void>();

export function releaseButtonPopup(button: HTMLElement, owner: HTMLElement): void {
  if (buttonPopupOwners.get(button) !== owner) return;
  buttonPopupOwners.delete(button);
  buttonDisclosureRefresh.get(button)?.();
}

// Global ARIA on the shadow host also applies to its native focus target.
export function syncButtonAria(
  host: HTMLElement,
  button: HTMLElement | null | undefined,
  name: string | null,
): void {
  if (!button) return;
  button.ariaDescription = host.ariaDescription;
  if (!buttonPopupOwners.has(button)) button.ariaHasPopup = host.ariaHasPopup;
  button.ariaLabel = name;
}
