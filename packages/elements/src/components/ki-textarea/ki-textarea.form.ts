const KI_TEXTAREA_DEFAULT_ROWS = 2;

export const defaultMaxlengthErrorText = 'Shorten the text to fit the character limit.';

// English defaults, whatever the page or device language. On the web the
// minimum and required messages apply only where the browser has none.
// `maxlength-error-text` replaces the maximum message, `error-text` all three.
export const textareaValidationMessages = {
  tooShort: (minimum: number) => `Enter at least ${String(minimum)} characters.`,
  tooLong: defaultMaxlengthErrorText,
  required: 'Fill out this field.',
} as const;

export function normalizeKiTextareaNewlines(value: string | null | undefined): string {
  return (value ?? '').replace(/\r\n?/gu, '\n');
}

export function normalizeKiTextareaRows(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(numeric) || numeric < 1) {
    return KI_TEXTAREA_DEFAULT_ROWS;
  }

  return Math.floor(numeric);
}
