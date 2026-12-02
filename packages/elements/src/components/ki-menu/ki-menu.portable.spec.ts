import { expect, it } from 'vitest';
import { menuKeepsOpen, menuSelection } from './ki-menu.selection';

it('applies the checkable close policy and ignores disabled actions', () => {
  const item = { value: 'pin', checked: false, disabled: false };
  expect(menuSelection({ ...item, type: 'checkbox' })).toEqual({ value: 'pin', checked: true });
  expect(menuSelection({ ...item, type: 'checkbox', checked: true })).toEqual({
    value: 'pin',
    checked: false,
  });
  expect(menuSelection({ ...item, type: 'radio' })).toEqual({ value: 'pin', checked: true });
  expect(menuSelection({ ...item, type: 'item', disabled: true })).toBeUndefined();
  expect(menuKeepsOpen('checkbox')).toBe(true);
  expect(menuKeepsOpen('radio')).toBe(false);
  expect(menuKeepsOpen('item')).toBe(false);
});
