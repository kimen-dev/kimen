// @native:ki-option
// @spec:005-ki-select

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSelect } from '@kimen/react-native/ki-select';
import { tokens } from '@kimen/react-native/theme/onmars/ki-select';
import { renderThemed, state } from './support.js';

it('S4 S12 exposes option description and guards a disabled option', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiSelect label="Region" value="e" onChange={change}>
      <KiOption value="e">Europe</KiOption>
      <KiOption value="a" description="Outside delivery area" disabled>
        Americas
      </KiOption>
    </KiSelect>,
    { groups: [tokens] },
  );
  await fireEvent.press(screen.getByRole('combobox'));
  const disabled = screen.getByRole('option', { name: 'Americas' });
  expect(disabled.props.accessibilityHint).toBe('Outside delivery area');
  expect(state(disabled).disabled).toBe(true);
  expect(state(screen.getByRole('option', { name: 'Europe' })).selected).toBe(true);
  await fireEvent(disabled, 'accessibilityTap');
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByRole('option', { name: 'Americas' })).toBeTruthy();
});
