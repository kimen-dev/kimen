import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiCheckbox } from '@kimen/react-native/ki-checkbox';
import { KiRadioGroup } from '@kimen/react-native/ki-radio-group';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as radioGroup } from '@kimen/react-native/theme/onmars/ki-radio-group';
import { fields, renderFields } from './fields-support.js';

it('[047 S1] includes the visible checkbox qualifier in its authored accessible name', async () => {
  await renderFields(<KiCheckbox accessibilityLabel="Regions" labelHint="(opcional)" />, [
    checkbox,
  ]);
  expect(screen.getByRole('checkbox', { name: 'Regions (opcional)' })).toBeOnTheScreen();
  expect(screen.getByText('(opcional)')).toBeOnTheScreen();
});

it('renders the group label hint with its label and hides them together', async () => {
  const group = (labelHidden = false) => (
    <KiRadioGroup label="Regions" labelHint="(obligatorio)" required labelHidden={labelHidden} />
  );
  const view = await renderFields(group(), [radioGroup]);
  expect(screen.getByText('Regions')).toBeOnTheScreen();
  expect(screen.getByText('(obligatorio)')).toBeOnTheScreen();
  expect(screen.getByLabelText('Regions (obligatorio)')).toBeOnTheScreen();
  await view.rerender(fields(group(true), [radioGroup]));
  expect(screen.queryByText('(obligatorio)')).toBeNull();
  expect(screen.getByLabelText('Regions (obligatorio)')).toBeOnTheScreen();
});
