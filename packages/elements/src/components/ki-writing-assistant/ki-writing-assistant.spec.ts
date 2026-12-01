import { expect, it } from 'vitest';
import { readActions, readVersions, rewriteDiff } from './ki-writing-assistant.model';

it('retains the parent action for named options and trims invalid entries', () => {
  expect(
    readActions(
      '[{"id":"tone","label":"Tone","options":[{"id":"warm","label":"Warm"},{}]},{"id":"bad"}]',
    ),
  ).toEqual([{ id: 'tone', label: 'Tone', options: [{ id: 'warm', label: 'Warm' }] }]);
});

it('reads numeric counts and preserves exact historical text', () => {
  expect(readVersions('2')).toBe(2);
  expect(readVersions('["","  indented",3]')).toEqual(['', '  indented']);
  expect(readVersions(-4)).toBeUndefined();
});

it('preserves shared words and marks the replacement as literal text', () => {
  expect(rewriteDiff('A chart with 10 rows', 'A chart with <b>8</b> rows')).toEqual({
    start: 'A chart with ',
    removed: '10',
    added: '<b>8</b>',
    end: ' rows',
  });
  expect(rewriteDiff('same', 'same')).toEqual({ start: 'same', removed: '', added: '', end: '' });
});
