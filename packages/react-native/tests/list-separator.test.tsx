// @spec:016-ki-list
// @native:ki-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { selectNativeTheme } from '@kimen/react-native/theme/material3';
import { tokens } from '@kimen/react-native/theme/material3/ki-list';
import { first, hosts, renderThemed, state, styles, themed } from './support.js';

it.each([
  ['light', 27],
  ['dark', 28],
] as const)(
  'S7 paints exactly one Material 3 %s list boundary on API %i',
  async (scheme, version) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(version);
    const color = tokens.select({ scheme, increasedContrast: true })['ki-list-item-divider-color'];
    const width = tokens.select({ scheme })['ki-list-item-divider-width'];
    const theme = { theme: selectNativeTheme, groups: [tokens], scheme };
    const results = (selection: 'none' | 'single') => (
      <KiList label="Results" selection={selection}>
        <KiListItem selected>First</KiListItem>
        <KiListItem>Second</KiListItem>
      </KiList>
    );
    const view = await renderThemed(results('none'), theme);
    const boundaries = () => hosts('View').filter((node) => styles(node).height === width);
    expect(boundaries()).toHaveLength(1);
    expect(styles(first(boundaries()))).toMatchObject({
      borderBottomWidth: width,
      borderBottomColor: color,
    });
    expect(first(boundaries()).props.accessibilityElementsHidden).toBe(true);
    expect(first(boundaries()).props.pointerEvents).toBe('none');

    await view.rerender(themed(results('single'), theme));
    expect(state(screen.getByLabelText('First')).checked).toBe(true);
    const focus = selectNativeTheme({ scheme }).tokens;
    expect(styles(first(boundaries())).marginBlockStart).toBeGreaterThan(
      focus['ki-focus-ring-width'] + focus['ki-focus-ring-offset'],
    );
  },
);
