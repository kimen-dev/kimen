/** Read a pre-upgrade edit when the host still carries the rendered default. */
export function earlyCheckedEdit(
  input: HTMLInputElement | null | undefined,
  authored: boolean,
): boolean | undefined {
  return input?.defaultChecked === authored && input.checked !== authored
    ? input.checked
    : undefined;
}
