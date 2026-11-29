export function preventMultiClickSelection(event: MouseEvent): void {
  if (event.detail > 1) event.preventDefault();
}
