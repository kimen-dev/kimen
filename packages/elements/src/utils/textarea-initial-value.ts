import { normalizeKiTextareaNewlines } from '../components/ki-textarea/ki-textarea.form';

export function setTextareaServerDefault(
  field: HTMLTextAreaElement | undefined,
  value: string | undefined,
): void {
  if (!field) return;
  const text = normalizeKiTextareaNewlines(value);
  // The HTML parser consumes one LF after the opening textarea tag.
  field.textContent = text.startsWith('\n') ? '\n' + text : text;
}

export function pendingTextareaEdit(
  field: HTMLTextAreaElement | null | undefined,
  value: string | undefined,
): string | undefined {
  // Keep the edit when the host still carries the default delivered by SSR.
  if (
    field?.defaultValue === normalizeKiTextareaNewlines(value) &&
    field.value !== field.defaultValue
  ) {
    return field.value;
  }
  return undefined;
}
