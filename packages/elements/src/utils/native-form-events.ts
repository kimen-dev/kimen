/** Report a user commit after the host's property and form value are synchronized. */
export function dispatchFormChange(host: HTMLElement): void {
  host.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
}

/** Report a value the host's property already holds while the user is still editing. */
export function dispatchFormInput(host: HTMLElement): void {
  host.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
}

export function dispatchFormCommit(host: HTMLElement): void {
  dispatchFormInput(host);
  dispatchFormChange(host);
}
