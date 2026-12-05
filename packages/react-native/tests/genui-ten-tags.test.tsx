// @spec:294-react-native-genui-renderer
import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GenUiApp } from '../scripts/fixtures/genui-ten-tags.js';

it('S7 renders the list row and select option in the measured consumer', async () => {
  const spec = {
    version: 1,
    root: {
      component: 'ki-card',
      slots: {
        '': [
          {
            component: 'ki-list',
            slots: { '': [{ component: 'ki-list-item', slots: { '': ['First row'] } }] },
          },
          {
            component: 'ki-select',
            props: { label: 'Region' },
            slots: {
              '': [{ component: 'ki-option', props: { value: 'eu' }, slots: { '': ['Europe'] } }],
            },
          },
        ],
      },
    },
  };
  const onDiagnostic = jest.fn();
  await render(<GenUiApp spec={spec} onDiagnostic={onDiagnostic} />);
  expect(onDiagnostic).not.toHaveBeenCalled();
  expect(screen.getByText('First row')).toBeVisible();
  await fireEvent.press(screen.getByRole('combobox', { name: 'Region' }));
  expect(screen.getByRole('option', { name: 'Europe' })).toBeVisible();
});
