import { expect, it } from 'vitest';
import { readSchemaContent, schemaChoices, schemaFieldError } from './ki-form.schema-data.js';
import { aggregateFormValidity } from './ki-form.validity.js';

it('reads scalar answers from either platform and keeps their types', () => {
  const data = { notes: 'hello', days: '3', signed: false };
  expect(
    readSchemaContent(
      {
        type: 'object',
        properties: {
          notes: { type: 'string' },
          days: { type: 'integer' },
          signed: { type: 'boolean' },
          size: { type: 'number' },
        },
      },
      (name) => data[name as keyof typeof data],
    ),
  ).toEqual({ notes: 'hello', days: 3, signed: false });
  expect(schemaChoices({ type: 'string', enum: ['a', 'b'], enumNames: ['Apple'] })).toEqual([
    { value: 'a', label: 'Apple' },
    { value: 'b', label: 'b' },
  ]);
});

it('S6 preserves native numbers and excludes files from scalar schema answers', () => {
  const values: Record<string, unknown> = {
    copies: 4,
    title: { name: 'invoice.csv', type: 'text/csv' },
    approved: '',
    date: '',
  };
  expect(
    readSchemaContent(
      {
        type: 'object',
        properties: {
          copies: { type: 'integer' },
          title: { type: 'string' },
          approved: { type: 'boolean' },
          date: { type: 'string', format: 'date' },
        },
      },
      (name) => values[name],
    ),
  ).toEqual({ copies: 4, approved: true });
});

it('collects errors in field order and exposes the first invalid field', () => {
  const labels = {
    integerLabel: 'Whole number',
    minLengthLabel: '{limit} minimum',
    maxLengthLabel: '{limit} maximum',
  };
  const errors = [
    schemaFieldError({ type: 'integer' }, 1.5, labels),
    schemaFieldError({ type: 'string' }, 'ok', labels),
    schemaFieldError({ type: 'string', minLength: 3 }, 'no', labels),
  ];
  expect(aggregateFormValidity(errors, Boolean)).toEqual({
    errors: ['Whole number', '3 minimum'],
    first: 'Whole number',
    valid: false,
  });
});
