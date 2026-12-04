/** Native textarea values normalize both CR and CRLF to LF. */
export function nativeTextareaValue(value: string | null | undefined): string {
  return (value ?? '').replace(/\r\n?/gu, '\n');
}

export function setTextareaServerDefault(
  field: HTMLTextAreaElement | undefined,
  value: string | undefined,
): void {
  if (!field) return;
  const text = nativeTextareaValue(value);
  // The HTML parser consumes one LF after the opening textarea tag.
  field.textContent = text.startsWith('\n') ? '\n' + text : text;
}

export function pendingTextareaEdit(
  field: HTMLTextAreaElement | null | undefined,
  value: string | undefined,
): string | undefined {
  // Keep the edit when the host still carries the default delivered by SSR.
  if (field?.defaultValue === nativeTextareaValue(value) && field.value !== field.defaultValue) {
    return field.value;
  }
  return undefined;
}
