// Global ARIA on the shadow host also applies to its native focus target.
export function syncButtonAria(
  host: HTMLElement,
  button: HTMLElement | null | undefined,
  name?: string | null,
): void {
  if (!button) return;
  if (name !== undefined) button.ariaLabel = name;
  button.ariaDescription = host.ariaDescription;
  button.ariaHasPopup = host.ariaHasPopup;
}
