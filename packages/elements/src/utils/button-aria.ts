// Stencil's bundled DOM types predate ARIA element reflection.
export function supportsAriaControls(
  control: HTMLElement,
): control is HTMLElement & { ariaControlsElements: readonly Element[] | null } {
  return 'ariaControlsElements' in control;
}

export const buttonPopupOwners = new WeakMap<HTMLElement, HTMLElement>();
export const buttonDisclosureRefresh = new WeakMap<HTMLElement, (hadControls: boolean) => void>();

export function updateButtonPopup(
  button: HTMLElement,
  popup: 'dialog' | 'menu',
  expanded: boolean,
): void {
  const state = String(expanded);
  if (button.getAttribute('aria-haspopup') !== popup) button.setAttribute('aria-haspopup', popup);
  if (button.getAttribute('aria-expanded') !== state) button.setAttribute('aria-expanded', state);
}

export function syncButtonControls(button: HTMLElement, targets: readonly Element[] | null): void {
  if (!supportsAriaControls(button)) return;
  const current = button.ariaControlsElements;
  if (
    targets?.length !== current?.length ||
    targets?.some((target, i) => target !== current?.[i])
  ) {
    button.ariaControlsElements = targets;
  }
}

export function releaseButtonPopup(
  button: HTMLElement,
  owner: HTMLElement,
  restore: () => void,
  hadControls = false,
): void {
  if (buttonPopupOwners.get(button) !== owner) return;
  buttonPopupOwners.delete(button);
  const refresh = buttonDisclosureRefresh.get(button);
  if (refresh) refresh(hadControls);
  else restore();
}

// Global ARIA on the shadow host also applies to its native focus target.
export function syncButtonAria(
  host: HTMLElement,
  button: HTMLElement | null | undefined,
  name: string | null,
): void {
  if (!button) return;
  if (button.ariaDescription !== host.ariaDescription)
    button.ariaDescription = host.ariaDescription;
  if (!buttonPopupOwners.has(button) && button.ariaHasPopup !== host.ariaHasPopup) {
    button.ariaHasPopup = host.ariaHasPopup;
  }
  if (button.ariaLabel !== name) button.ariaLabel = name;
}
