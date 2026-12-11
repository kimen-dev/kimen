const KI_TEXTAREA_DEFAULT_ROWS = 2;

export const defaultMaxlengthErrorText = 'Shorten the text to fit the character limit.';

// English defaults, whatever the page or device language. On the web the
// minimum and required messages apply only where the browser has none.
// `maxlength-error-text` replaces the maximum message, `error-text` all three.
const tooShortText = 'Enter at least {min} characters.';
const requiredText = 'Fill out this field.';

export const textareaValidationMessages = {
  tooShort: (minimum: number) => tooShortText.replace('{min}', String(minimum)),
  tooLong: defaultMaxlengthErrorText,
  required: requiredText,
} as const;

/** Resolves a built-in string of `ki-textarea` for the page or element language. */
export type TextareaTextResolver = (key: string, value: string) => string;

/**
 * The same three messages in the reader's language. The keys are `tooShortText`
 * and `requiredText` (generator extras) and `maxlengthErrorText` in the packs.
 */
export function localizedTextareaMessages(text: TextareaTextResolver): {
  readonly tooShort: (minimum: number) => string;
  readonly tooLong: string;
  readonly required: string;
} {
  return {
    tooShort: (minimum: number) =>
      text('tooShortText', tooShortText).replace('{min}', String(minimum)),
    tooLong: text('maxlengthErrorText', defaultMaxlengthErrorText),
    required: text('requiredText', requiredText),
  };
}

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
