// @spec:107-interactive-list
// @native:ki-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import { I18nManager, Platform, Pressable } from 'react-native';

import { KiLink } from '@kimen/react-native/ki-link';
import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { tokens } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as itemTokens } from '@kimen/react-native/theme/onmars/ki-list-item';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialList } from '@kimen/react-native/theme/material3/ki-list';
import { tokens as materialItem } from '@kimen/react-native/theme/material3/ki-list-item';
import { renderThemed, state, styles, themed } from './support.js';

const theme = { groups: [tokens, itemTokens, link] };
const option = (name: string) => screen.getByRole('option', { name });

it('S2 S4 S5 S8 changes selection after activation and keeps disabled rows out of hardware focus', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const change = jest.fn(() => {
    expect(state(option('South')).selected).toBe(true);
  });
  await renderThemed(
    <KiList selection="single" label="Regions" onKiChange={change}>
      <KiListItem selected>North</KiListItem>
      <KiListItem disabled>Central</KiListItem>
      <KiListItem value="south">South</KiListItem>
    </KiList>,
    theme,
  );
  expect(screen.getByLabelText('Regions').props.focusable).toBe(false);
  expect(screen.getAllByRole('option').map(({ props }) => props.accessibilityLabel)).toEqual([
    'North',
    'South',
  ]);
  const disabled = screen.getByLabelText('Central');
  expect(disabled.props).toMatchObject({
    accessible: false,
    focusable: false,
    screenReaderFocusable: true,
    role: 'option',
  });
  await fireEvent(disabled, 'accessibilityTap');
  await fireEvent(option('South'), 'focus');
  expect(state(option('North')).selected).toBe(true);
  expect(change).not.toHaveBeenCalled();
  await fireEvent(option('South'), 'accessibilityTap');
  expect(state(option('North')).selected).toBe(false);
  expect(change.mock.calls).toEqual([[{ value: 'south' }]]);
});

it('S6 toggles a multiple choice once per native activation in source order', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiList selection="multiple" label="Regions" onKiChange={change}>
      <KiListItem>North</KiListItem>
      <KiListItem selected>South</KiListItem>
    </KiList>,
    theme,
  );
  await userEvent.setup().press(option('North'));
  expect(change.mock.calls).toEqual([[{ value: ['North', 'South'] }]]);
  await fireEvent(option('South'), 'accessibilityTap');
  expect(change.mock.calls).toEqual([[{ value: ['North', 'South'] }], [{ value: ['North'] }]]);
});

it('S1 S15 S19 S20 S21 S22 preserves authored navigation, route rules and theme treatment', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const route = jest.fn();
  await renderThemed(
    <KiList label="Pages">
      <KiListItem href="/archive">Archive</KiListItem>
      <KiListItem href="/wrong">
        <KiLink href="/project">Project</KiLink>
      </KiListItem>
      <KiListItem href="java\tscript:bad">Unsafe</KiListItem>
    </KiList>,
    { ...theme, onNavigate: route },
  );
  await fireEvent(screen.getByRole('link', { name: 'Archive' }), 'accessibilityTap');
  await userEvent.setup().press(screen.getByRole('link', { name: 'Project' }));
  await fireEvent(screen.getByRole('link', { name: 'Unsafe' }), 'accessibilityTap');
  expect(route.mock.calls).toEqual([['/archive'], ['/project']]);
  expect(styles(screen.getByRole('link', { name: 'Archive' })).direction).toBe('rtl');
  expect(screen.getByRole('link', { name: 'Project' }).props.focusable).toBe(true);
});

it('S3 S9 warns about conflicting interactions and names an independent direct control', async () => {
  const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const control = <Pressable accessibilityRole="switch" onPress={() => undefined} />;
  await renderThemed(
    <KiList label="Settings">
      <KiListItem href="/wrong" end={control}>
        Email updates
      </KiListItem>
    </KiList>,
    theme,
  );
  expect(warning).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('switch', { name: 'Email updates' })).toBeOnTheScreen();
  expect(screen.getByRole('link', { name: 'Email updates' })).toBeOnTheScreen();
});

it('S13 S14 S16 S17 S18 paints selected and focused rows and provides spacing and touch targets', async () => {
  const list = (
    <KiList selection="multiple" label="Regions">
      <KiListItem selected>North</KiListItem>
      <KiListItem>South</KiListItem>
    </KiList>
  );
  const view = await renderThemed(list, theme);
  const resting = styles(option('North')).backgroundColor;
  const settings = {
    scheme: 'dark' as const,
    density: 'touch' as const,
    groups: [materialList, materialItem],
    theme: (options: Parameters<typeof material>[0]) =>
      material({ ...options, increasedContrast: true, reducedMotion: true }),
  };
  await view.rerender(themed(list, settings));
  expect(styles(option('North')).backgroundColor).not.toBe(resting);
  expect(styles(option('North')).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(screen.getByLabelText('Regions')).paddingInline).toBeGreaterThan(0);
  expect(styles(screen.getByLabelText('Regions')).gap).toBeGreaterThan(0);
  await fireEvent(option('North'), 'focus');
  expect(state(option('North')).selected).toBe(true);
});
