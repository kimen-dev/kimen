import { fieldTextLength } from '../../utils/field-count';
import { editedRange } from '../ki-prompt-input/ki-prompt-input.mentions';
import type { DraftSelection } from '../ki-prompt-input/ki-prompt-input.mentions';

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

function splitsCodePoint(text: string, offset: number): boolean {
  return (text.codePointAt(offset - 1) ?? 0) > 0xffff;
}

/** Fit the insertion against the normalized candidate, preserving both sides of the edit. */
export function fitKiTextareaReplacement(
  previous: string,
  start: number,
  end: number,
  insertion: string,
  maximum: number | undefined,
): string | undefined {
  if (
    maximum !== undefined &&
    (splitsCodePoint(previous, start) || splitsCodePoint(previous, end))
  ) {
    return undefined;
  }
  const prefix = previous.slice(0, start);
  const suffix = previous.slice(end);
  // A CR adjoining a retained LF completes that line ending.
  const rawInsertion =
    insertion.endsWith('\r') && suffix.startsWith('\n') ? insertion.slice(0, -1) : insertion;
  const inserted = normalizeKiTextareaNewlines(rawInsertion);
  if (maximum === undefined) return inserted;
  const candidate = normalizeKiTextareaNewlines(prefix + inserted + suffix);
  if (!inserted || fieldTextLength(candidate) <= maximum) return inserted;

  const available = maximum - fieldTextLength(normalizeKiTextareaNewlines(prefix + suffix));
  let length = 0;
  for (const point of inserted) {
    const next = length + fieldTextLength(point);
    if (next > available) break;
    length = next;
  }
  return length > 0 ? inserted.slice(0, length) : undefined;
}

/** Locate the raw edit before newline normalization removes its boundaries. */
export function fitKiTextareaEdit(
  previous: string,
  input: string,
  maximum: number | undefined,
  selection: DraftSelection | undefined,
): string {
  const change = editedRange(previous, input, selection);
  const inputEnd = change.start + change.insertedLength;
  const start =
    change.start -
    Number(splitsCodePoint(previous, change.start) || splitsCodePoint(input, change.start));
  const extra = Number(splitsCodePoint(previous, change.end) || splitsCodePoint(input, inputEnd));
  const end = change.end + extra;
  const replacement = fitKiTextareaReplacement(
    previous,
    start,
    end,
    input.slice(start, inputEnd + extra),
    maximum,
  );
  return replacement === undefined
    ? previous
    : normalizeKiTextareaNewlines(previous.slice(0, start) + replacement + previous.slice(end));
}
