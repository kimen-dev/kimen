// @spec:016-ki-list
// @native:ki-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { first, hosts, renderThemed, state, styles, themed } from './support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

const cases = nativeThemeNames.flatMap((name) =>
  (['light', 'dark'] as const).flatMap((scheme) =>
    [27, 28].map((version) => ({ name, scheme, version })),
  ),
);
it.each(cases)(
  'S7 paints exactly one $name $scheme list boundary on API $version',
  async ({ name, scheme, version }) => {
    const selectNativeTheme = themeSelector(name);
    const tokens = first(themeGroups(name, 'ki-list'));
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
    const boundaries = () =>
      hosts('View').filter((node) => styles(node).borderBottomWidth === width);
    const count = width !== undefined && width > 0 ? 1 : 0;
    expect(boundaries()).toHaveLength(count);
    if (count > 0) {
      expect(styles(first(boundaries()))).toMatchObject({
        borderBottomWidth: width,
        borderBottomColor: color,
      });
      expect(first(boundaries()).props.accessibilityElementsHidden).toBe(true);
      expect(first(boundaries()).props.pointerEvents).toBe('none');
    }

    await view.rerender(themed(results('single'), theme));
    expect(state(screen.getByLabelText('First')).checked).toBe(true);
    expect(boundaries()).toHaveLength(count);
    if (count > 0) {
      const focus = selectNativeTheme({ scheme }).tokens;
      expect(styles(first(boundaries())).marginBlockStart).toBeGreaterThan(
        focus['ki-focus-ring-width'] + focus['ki-focus-ring-offset'],
      );
    }
  },
);
