// @spec:281-react-native-form-composites
// @native:ki-select
// @native:ki-combobox
// @native:ki-search
// @native:ki-filter-bar

import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import type { ComponentRef, ReactElement, RefObject } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import type { View } from 'react-native';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiFilterBar } from '@kimen/react-native/ki-filter-bar';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiSearchSuggestion } from '@kimen/react-native/ki-search-suggestion';
import { KiSelect } from '@kimen/react-native/ki-select';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as combobox } from '@kimen/react-native/theme/onmars/ki-combobox';
import { tokens as filterBar } from '@kimen/react-native/theme/onmars/ki-filter-bar';
import { tokens as search } from '@kimen/react-native/theme/onmars/ki-search';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { modalContainer } from './overlay-support.js';
import { first, renderThemed, themed } from './support.js';

jest.mock('react-native/Libraries/Modal/Modal', () =>
  jest.requireActual('react-native/Libraries/Modal/Modal'),
);

const groups = [chip, combobox, filterBar, search, select];
const options = [
  <KiOption key="eu" value="eu">
    Europe
  </KiOption>,
  <KiOption key="as" value="as">
    Asia
  </KiOption>,
];
type OpenerRef = RefObject<ComponentRef<typeof View> | null>;

interface Picker {
  name: string;
  render: (change: () => void, openerRef: OpenerRef) => ReactElement;
  open: () => Promise<void>;
  closeAction?: () => () => void;
  expectSelection: () => void | Promise<void>;
}

const cases: Picker[] = [
  {
    name: 'Select',
    render: (onChange, openerRef) => (
      <KiSelect label="Region" value="eu" openerRef={openerRef} onChange={onChange}>
        {options}
      </KiSelect>
    ),
    open: () => fireEvent.press(screen.getByRole('combobox')),
    expectSelection: () => {
      expect(screen.getByRole('combobox').props.accessibilityValue).toEqual({ text: 'Europe' });
    },
  },
  {
    name: 'Combobox',
    render: (onChange) => (
      <KiCombobox label="Region" value="eu" onChange={onChange}>
        {options}
      </KiCombobox>
    ),
    open: () => fireEvent(screen.getByRole('combobox'), 'focus'),
    expectSelection: () => {
      expect(screen.getByDisplayValue('Europe')).toBeTruthy();
    },
  },
  {
    name: 'Search',
    render: (onKiSearch) => (
      <KiSearch mode="fullscreen" label="Region" value="Europe" onKiSearch={onKiSearch}>
        <KiSearchSuggestion value="Asia">Asia</KiSearchSuggestion>
      </KiSearch>
    ),
    open: () => fireEvent(screen.getByRole('searchbox'), 'focus'),
    // On iOS the Back action dismisses even when Escape would clear a nonempty query.
    closeAction: () =>
      screen.getByRole('button', { name: 'Back' }).props.onAccessibilityTap as () => void,
    expectSelection: () => {
      expect(screen.getByDisplayValue('Europe')).toBeTruthy();
    },
  },
  {
    name: 'Filter Bar',
    render: (onKiFilterChange) => (
      <KiFilterBar
        onKiFilterChange={onKiFilterChange}
        valueJson='{"region":"eu"}'
        filters={[
          {
            key: 'region',
            label: 'Region',
            options: [
              { value: 'eu', label: 'Europe' },
              { value: 'as', label: 'Asia' },
            ],
          },
        ]}
      />
    ),
    open: () => fireEvent.press(screen.getByRole('button', { name: 'Region' })),
    expectSelection: async () => {
      expect(await screen.findByText('Region: Europe')).toBeTruthy();
    },
  },
];

it.each(cases)(
  'S5 $name preserves the committed selection and restores trigger focus after iOS dismissal',
  async ({ render, open, closeAction, expectSelection }) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
    jest
      .spyOn(native, 'findNodeHandle', 'get')
      .mockReturnValue(
        ({ props }: { props: { accessibilityLabel?: string; autoFocus?: boolean } }) =>
          props.accessibilityLabel === 'Region' && !props.autoFocus ? 101 : 102,
      );
    const focus = jest
      .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
      .mockImplementation(() => undefined);
    const change = jest.fn();
    const themeOptions = {
      groups,
      theme: () => selectNativeTheme({ reducedMotion: false }),
    };
    const view = await renderThemed(render(change, { current: null }), themeOptions);
    await expectSelection();
    await open();
    // The host can replace Select's optional ref without replacing the mounted trigger.
    await view.rerender(themed(render(change, { current: null }), themeOptions));
    const queued = (await screen.findByRole('option', { name: 'Asia' })).props
      .onAccessibilityTap as () => void;
    const nativeHosts = () =>
      screen.container.queryAll(
        ({ props }) =>
          typeof props.identifier === 'number' && typeof props.onRequestClose === 'function',
      );
    const nativeModal = first(nativeHosts());
    const show = nativeModal.props.onShow as () => void;
    const close = closeAction?.() ?? (nativeModal.props.onRequestClose as () => void);
    const finish = nativeModal.props.onDismiss as () => void;
    await act(() => {
      show();
    });
    expect(focus).toHaveBeenLastCalledWith(102);
    focus.mockClear();
    await act(() => {
      close();
      queued();
    });
    expect(modalContainer().props).toMatchObject({
      pointerEvents: 'none',
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(screen.queryByRole('option', { name: 'Asia' })).toBeNull();
    expect(first(nativeHosts()).props.visible).toBe(false);
    expect(focus).not.toHaveBeenCalled();
    await act(() => {
      queued();
      finish();
    });
    expect(change).not.toHaveBeenCalled();
    expect(nativeHosts()).toHaveLength(0);
    expect(focus.mock.calls).toEqual([[101]]);
    await expectSelection();
  },
);
