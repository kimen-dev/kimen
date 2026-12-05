// @native:ki-combobox
// @spec:095-ki-combobox
import { expect, it, jest } from '@jest/globals';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiOption } from '@kimen/react-native/ki-option';
import { tokens } from '@kimen/react-native/theme/onmars/ki-combobox';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { holdLazyImports } from './hold-lazy-imports.js';
import type * as Cold from './hold-lazy-imports.js';
import { renderThemed, state } from './support.js';

jest.mock('react', () =>
  jest.requireActual<typeof Cold>('./hold-lazy-imports.js').mockReactWithHeldLazyImports(),
);

it('S6 dismisses a cold picker without changing its selection or reopening at chunk arrival', async () => {
  const release = holdLazyImports();
  const onChange = jest.fn();
  await renderThemed(
    <KiCombobox label="City" defaultValue="rome" onChange={onChange}>
      <KiOption value="rome">Rome</KiOption>
      <KiOption value="paris">Paris</KiOption>
    </KiCombobox>,
    { groups: [tokens] },
  );
  const opener = () => screen.getByRole('combobox', { name: 'City' });
  await fireEvent(opener(), 'focus');
  await fireEvent.changeText(opener(), 'Pa');
  expect(opener()).toHaveProp('value', 'Pa');
  expect(state(opener())).toMatchObject({ expanded: true, busy: true });
  await fireEvent(opener(), 'accessibilityEscape');
  await act(release);
  expect(opener()).toHaveProp('value', 'Rome');
  expect(state(opener())).toMatchObject({ expanded: false, busy: false });
  expect(screen.queryByRole('option')).toBeNull();
  expect(onChange).not.toHaveBeenCalled();
  await fireEvent(opener(), 'focus');
  expect(screen.getByRole('option', { name: 'Rome', selected: true })).toBeOnTheScreen();
});
