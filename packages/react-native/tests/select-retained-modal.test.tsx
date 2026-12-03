// @native:ki-select
// @spec:005-ki-select
// @spec:281-react-native-form-composites

import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import type { createElement } from 'react';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { KiSelect } from '@kimen/react-native/ki-select';
import { KiOption } from '@kimen/react-native/ki-option';
import { tokens } from '@kimen/react-native/theme/onmars/ki-select';
import { modal, modalContainer } from './overlay-support.js';
import { renderThemed } from './support.js';

jest.mock('react-native/Libraries/Modal/Modal', () => ({
  __esModule: true,
  default: (props: { children: ReactNode }) => {
    const react = jest.requireActual<{ createElement: typeof createElement }>('react');
    return react.createElement('Modal', props, props.children);
  },
}));

const groups = [tokens];
const options = <KiOption value="eu">Europe</KiOption>;

it('S5 S9 S20 ignores a queued option after iOS starts closing its retained modal', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const change = jest.fn();
  await renderThemed(
    <KiSelect label="Region" onChange={change}>
      {options}
    </KiSelect>,
    { groups },
  );
  await fireEvent.press(screen.getByRole('combobox'));
  const activate = screen.getByRole('option', { name: 'Europe' }).props
    .onAccessibilityTap as () => void;
  const close = modal().props.onRequestClose as () => void;
  await act(() => {
    close();
    activate();
  });
  expect(change).not.toHaveBeenCalled();
  expect(modalContainer().props).toMatchObject({
    pointerEvents: 'none',
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  });
});
