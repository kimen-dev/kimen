const KI_TEXTAREA_DEFAULT_ROWS = 2;

export const defaultMaxlengthErrorText = 'Shorten the text to fit the character limit.';

const validationMessages = {
  en: {
    tooShort: (minimum: number) => `Enter at least ${String(minimum)} characters.`,
    tooLong: defaultMaxlengthErrorText,
    required: 'Fill out this field.',
  },
  es: {
    tooShort: (minimum: number) => `Escribe al menos ${String(minimum)} caracteres.`,
    tooLong: 'Acorta el texto para ajustarte al límite de caracteres.',
    required: 'Completa este campo.',
  },
};

export const textareaValidationLanguages = ['en', 'es'] as const;

export function textareaValidationMessages(
  locale: string | undefined,
): (typeof validationMessages)['en'] {
  const language = locale?.toLowerCase().split('-')[0];
  return validationMessages[language === 'es' ? 'es' : 'en'];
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
