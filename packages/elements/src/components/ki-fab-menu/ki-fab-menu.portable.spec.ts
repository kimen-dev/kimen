import { expect, it } from 'vitest';
import { FAB_MENU_MAX_ACTIONS, FAB_MENU_MIN_ACTIONS } from './ki-fab-menu.actions';

it('uses the existing action bounds for the floating stack', () => {
  expect(FAB_MENU_MIN_ACTIONS).toBe(2);
  expect(FAB_MENU_MAX_ACTIONS).toBe(6);
});
