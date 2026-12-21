import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiCheckbox } from '@kimen/react-native/ki-checkbox';
import { KiRadioGroup } from '@kimen/react-native/ki-radio-group';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as radioGroup } from '@kimen/react-native/theme/onmars/ki-radio-group';
import { fields, renderFields } from './fields-support.js';

it('renders a checkbox with an accessible name and only a visible label hint', async () => {
  await renderFields(<KiCheckbox accessibilityLabel="Regions" labelHint="(obligatorio)" />, [
    checkbox,
  ]);
  expect(screen.getByRole('checkbox', { name: 'Regions (obligatorio)' })).toBeOnTheScreen();
  expect(screen.getByText('(obligatorio)')).toBeOnTheScreen();
});

it('renders the group label hint with its label and hides them together', async () => {
  const group = (labelHidden = false) => (
    <KiRadioGroup label="Regions" labelHint="(obligatorio)" labelHidden={labelHidden} />
  );
  const view = await renderFields(group(), [radioGroup]);
  expect(screen.getByText('Regions')).toBeOnTheScreen();
  expect(screen.getByText('(obligatorio)')).toBeOnTheScreen();
  await view.rerender(fields(group(true), [radioGroup]));
  expect(screen.queryByText('(obligatorio)')).toBeNull();
});
