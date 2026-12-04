const KI_TEXTAREA_DEFAULT_ROWS = 2;

export const defaultMaxlengthErrorText = 'Shorten the text to fit the character limit.';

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
