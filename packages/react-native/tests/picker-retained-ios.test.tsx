// @spec:281-react-native-form-composites
// @native:ki-select
// @native:ki-combobox
// @native:ki-search
// @native:ki-filter-bar

import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Platform } from 'react-native';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiFilterBar } from '@kimen/react-native/ki-filter-bar';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiSearchSuggestion } from '@kimen/react-native/ki-search-suggestion';
import { KiSelect } from '@kimen/react-native/ki-select';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as combobox } from '@kimen/react-native/theme/onmars/ki-combobox';
import { tokens as filterBar } from '@kimen/react-native/theme/onmars/ki-filter-bar';
import { tokens as search } from '@kimen/react-native/theme/onmars/ki-search';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { modalContainer } from './overlay-support.js';
import { first, renderThemed } from './support.js';

jest.mock('react-native/Libraries/Modal/Modal', () =>
  jest.requireActual('react-native/Libraries/Modal/Modal'),
);

const groups = [combobox, filterBar, search, select];
const options = <KiOption value="eu">Europe</KiOption>;

interface Picker {
  name: string;
  render: (change: () => void) => ReactElement;
  open: () => Promise<void>;
}

const cases: Picker[] = [
  {
    name: 'Select',
    render: (onChange) => (
      <KiSelect label="Region" onChange={onChange}>
        {options}
      </KiSelect>
    ),
    open: () => fireEvent.press(screen.getByRole('combobox')),
  },
  {
    name: 'Combobox',
    render: (onChange) => (
      <KiCombobox label="Region" onChange={onChange}>
        {options}
      </KiCombobox>
    ),
    open: () => fireEvent(screen.getByRole('combobox'), 'focus'),
  },
  {
    name: 'Search',
    render: (onKiSearch) => (
      <KiSearch mode="fullscreen" open onKiSearch={onKiSearch}>
        <KiSearchSuggestion value="eu">Europe</KiSearchSuggestion>
      </KiSearch>
    ),
    open: () => Promise.resolve(),
  },
  {
    name: 'Filter Bar',
    render: (onKiFilterChange) => (
      <KiFilterBar
        onKiFilterChange={onKiFilterChange}
        filters={[{ key: 'region', label: 'Region', options: [{ value: 'eu', label: 'Europe' }] }]}
      />
    ),
    open: () => fireEvent.press(screen.getByRole('button', { name: 'Region' })),
  },
];

it.each(cases)(
  'S5 $name hides retained iOS children and rejects their queued activation',
  async ({ render, open }) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const change = jest.fn();
    await renderThemed(render(change), {
      groups,
      theme: (options) => selectNativeTheme({ ...options, reducedMotion: false }),
    });
    await open();
    const option = () => screen.getByRole('option', { name: 'Europe' });
    const queued = option().props.onAccessibilityTap as () => void;
    const nativeHosts = () =>
      screen.container.queryAll(
        ({ props }) =>
          typeof props.identifier === 'number' && typeof props.onRequestClose === 'function',
      );
    const nativeModal = first(nativeHosts());
    const close = nativeModal.props.onRequestClose as () => void;
    const finish = nativeModal.props.onDismiss as () => void;
    await act(() => {
      close();
      queued();
    });
    expect(modalContainer().props).toMatchObject({
      pointerEvents: 'none',
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(screen.queryByRole('option', { name: 'Europe' })).toBeNull();
    expect(first(nativeHosts()).props.visible).toBe(false);
    await act(() => {
      queued();
      finish();
    });
    expect(change).not.toHaveBeenCalled();
    expect(nativeHosts()).toHaveLength(0);
  },
);
