// @spec:294-react-native-genui-renderer
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { TestGenUiView as KiGenUiView } from './genui-support.js';
import { tokens as radio } from '@kimen/react-native/theme/onmars/ki-radio';
import { tokens as radioGroup } from '@kimen/react-native/theme/onmars/ki-radio-group';
import { renderThemed, state } from './support.js';

it('S1 commits the selected radio together with its declared report', async () => {
  const spec = {
    version: 1,
    actions: ['select'],
    root: {
      component: 'ki-radio-group',
      action: 'select',
      props: { label: 'Region', value: 'eu' },
      slots: {
        '': [
          { component: 'ki-radio', props: { value: 'eu' }, slots: { '': ['Europe'] } },
          { component: 'ki-radio', props: { value: 'am' }, slots: { '': ['Americas'] } },
        ],
      },
    },
  };
  const onAction = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} onAction={onAction} />, {
    groups: [radioGroup, radio],
  });
  await fireEvent.press(screen.getByRole('radio', { name: 'Americas' }));
  expect(state(screen.getByRole('radio', { name: 'Americas' })).checked).toBe(true);
  expect(state(screen.getByRole('radio', { name: 'Europe' })).checked).toBe(false);
  expect(onAction.mock.calls).toEqual([
    [{ action: 'select', path: 'root', data: { label: 'Region', value: 'am' } }],
  ]);
});
