import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textMetrics } from '../scripts/text-metrics.mjs';

test('discovers text dimensions and their aliases while leaving layout sizes alone', () => {
  const registry = {
    ki: {
      typography: { size: { body: { $value: '14px' } } },
      upcoming: {
        'field-size': { $value: '{ki.typography.size.body}' },
        'field-dense-size': { $value: '{ki.upcoming.field-size}' },
        'field-touch-size': { $value: '16px', $description: 'Minimum field font size.' },
        'field-line-height': { $value: '20px' },
        'glyph-size': { $value: '24px', $description: 'Edge of the glyph before the text.' },
        'target-size': { $value: '44px' },
      },
    },
  };
  assert.deepEqual(textMetrics([registry]), [
    'ki-typography-size-body',
    'ki-upcoming-field-dense-size',
    'ki-upcoming-field-line-height',
    'ki-upcoming-field-size',
    'ki-upcoming-field-touch-size',
  ]);
});
