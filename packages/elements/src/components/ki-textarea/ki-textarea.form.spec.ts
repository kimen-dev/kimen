import { describe, expect, it } from 'vitest';
import en from '../../locales/en';
import {
  localizedTextareaMessages,
  normalizeKiTextareaNewlines,
  normalizeKiTextareaRows,
  textareaValidationMessages,
} from './ki-textarea.form';

// @spec:004-ki-textarea
describe('normalizeKiTextareaRows', () => {
  it('S6 normalizes positive finite rows and floors fractional values', () => {
    expect(normalizeKiTextareaRows(1)).toBe(1);
    expect(normalizeKiTextareaRows(2)).toBe(2);
    expect(normalizeKiTextareaRows(6)).toBe(6);
    expect(normalizeKiTextareaRows(3.9)).toBe(3);
  });

  it('S6 normalizes invalid rows values to the default count', () => {
    expect(normalizeKiTextareaRows(undefined)).toBe(2);
    expect(normalizeKiTextareaRows(Number.NaN)).toBe(2);
    expect(normalizeKiTextareaRows('tall')).toBe(2);
    expect(normalizeKiTextareaRows(0)).toBe(2);
    expect(normalizeKiTextareaRows(-1)).toBe(2);
  });
});

// @spec:112-input-variants
it('S9 S10 normalizes both CR and CRLF while preserving retained line breaks', () => {
  expect(normalizeKiTextareaNewlines('AX\r\nB\rC\r\n\nD')).toBe('AX\nB\nC\n\nD');
});

// @spec:322-built-in-text-locales
describe('S12 the messages ki-textarea writes', () => {
  it('S12 match the English base the packs translate', () => {
    expect(en['ki-textarea']).toEqual({
      maxlengthErrorText: textareaValidationMessages.tooLong,
      requiredText: textareaValidationMessages.required,
      tooShortText: textareaValidationMessages.tooShort(0).replace('0', '{min}'),
    });
  });

  it('S9 keeps the minimum placeholder through the resolver', () => {
    const messages = localizedTextareaMessages((key, value) =>
      key === 'tooShortText' ? 'Escribe al menos {min} caracteres.' : value,
    );
    expect(messages.tooShort(5)).toBe('Escribe al menos 5 caracteres.');
    expect(messages.required).toBe(textareaValidationMessages.required);
  });
});
