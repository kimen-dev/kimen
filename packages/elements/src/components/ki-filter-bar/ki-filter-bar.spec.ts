import { describe, expect, it } from 'vitest';
import { normalizeFilterState, readFilters, readOptions } from './ki-filter-bar.state';

describe('filter bar configuration and state', () => {
  const ranges = [
    { value: 'all', label: 'Any time' },
    { value: 'week', label: 'Last week' },
  ];
  const options = [
    { value: 'failed', label: 'Failed' },
    { value: 'passed', label: 'Passed' },
  ];

  it('accepts JSON definitions and drops malformed, duplicate and reserved entries', () => {
    const status = { key: 'status', label: 'Status', options, multiple: true };
    expect(
      readFilters(JSON.stringify([status, status, null, { ...status, key: 'search' }])),
    ).toEqual([status]);
    expect(readFilters('{')).toEqual([]);
    expect(readOptions([...ranges, ranges[0], { value: '' }, null])).toEqual(ranges);
  });

  it('returns a full snapshot with configured values and canonical choice shapes', () => {
    const filters = readFilters([
      { key: 'status', label: 'Status', options, multiple: true },
      { key: 'owner', label: 'Owner', options: [{ value: 'ana', label: 'Ana' }] },
    ]);
    const selected = ['passed', 'missing', 'failed', 'passed'];
    const state = normalizeFilterState(
      { search: 'query', timeRange: 'missing', status: selected, owner: ['ana'], unknown: 'x' },
      filters,
      ranges,
    );
    expect(state).toEqual({
      search: 'query',
      timeRange: 'all',
      status: ['failed', 'passed'],
      owner: 'ana',
    });
    expect(state.status).not.toBe(selected);
  });

  it('treats unusual keys as data and rejects non-object values', () => {
    const filters = readFilters([{ key: '__proto__', label: 'Group', options }]);
    expect(normalizeFilterState('{"__proto__":"failed"}', filters, [])).toEqual({
      ['__proto__']: 'failed',
      search: '',
      timeRange: '',
    });
    expect(normalizeFilterState('["failed"]', filters, [])).toEqual({ search: '', timeRange: '' });
  });
});
