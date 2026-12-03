import { expect, it } from 'vitest';
import { type TabRecord, resolveTabSelectionState } from './ki-tabs.selection';

const row = (value: string, disabled = false): TabRecord => ({ value, disabled, duplicate: false });

it('settles a request when a late tab arrives, including a disabled owner', () => {
  const request = resolveTabSelectionState(
    [row('email')],
    { value: '', pendingValue: '' },
    'alerts',
  );
  expect(request).toEqual({ index: 0, pendingValue: 'alerts' });
  expect(
    resolveTabSelectionState([row('email'), row('alerts')], {
      value: 'email',
      pendingValue: request.pendingValue,
    }),
  ).toEqual({ index: 1, pendingValue: '' });
  expect(
    resolveTabSelectionState([row('email'), row('alerts', true)], {
      value: 'email',
      pendingValue: request.pendingValue,
    }),
  ).toEqual({ index: 0, pendingValue: '' });
});

it('carries selection when a retained tab is renamed and falls back when it leaves', () => {
  const tabs = [row('email'), row('alerts')];
  expect(
    resolveTabSelectionState(tabs, { value: 'notifications', pendingValue: '', previousIndex: 1 })
      .index,
  ).toBe(1);
  expect(resolveTabSelectionState(tabs, { value: 'notifications', pendingValue: '' }).index).toBe(
    0,
  );
});
