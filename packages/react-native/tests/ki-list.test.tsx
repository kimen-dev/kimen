// @spec:016-ki-list
// @native:ki-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import { I18nManager } from 'react-native';

import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { KiSwitch } from '@kimen/react-native/ki-switch';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as itemTokens } from '@kimen/react-native/theme/onmars/ki-list-item';
import { tokens as switchTokens } from '@kimen/react-native/theme/onmars/ki-switch';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialList } from '@kimen/react-native/theme/material3/ki-list';
import { tokens as materialItem } from '@kimen/react-native/theme/material3/ki-list-item';

import { first, hosts, renderThemed, styles, themed } from './support.js';
import { formContrast } from '../src/form-contrast.js';
import { accessories, accessoryTheme, activationPaths } from './list-accessory-cases.js';

const theme = { groups: [tokens, itemTokens] };

it('S1 S2 S3 S4 S5 S6 S10 S13 places the authored regions in order without taking hardware focus', async () => {
  const view = await renderThemed(
    <KiList label="Results">
      <KiListItem start={0} secondary={'Details'} end="Yesterday">
        First result
      </KiListItem>
      <KiListItem size={'other' as never}>Second result</KiListItem>
    </KiList>,
    theme,
  );
  const text = hosts('Text');
  expect(
    text.map(({ children }) => children.filter((child) => typeof child === 'string').join('')),
  ).toEqual(['0', 'First result', 'Details', 'Yesterday', 'Second result']);
  expect(screen.getByLabelText('Results').props).toMatchObject({
    focusable: false,
    accessibilityRole: 'list',
  });
  expect(screen.getByText('First result').props.numberOfLines).toBeUndefined();
  const second = styles(screen.getByText('Second result')).fontSize;
  await view.rerender(
    themed(
      <KiList>
        <KiListItem size="md">Second result</KiListItem>
      </KiList>,
      theme,
    ),
  );
  expect(styles(screen.getByText('Second result')).fontSize).toBe(second);
  expect(hosts('Text')).toHaveLength(1);
});

it('S7 S8 S9 S12 S14 updates native paint, text and direction with the active theme', async () => {
  const row = (
    <KiList>
      <KiListItem>First result</KiListItem>
    </KiList>
  );
  const view = await renderThemed(row, theme);
  const surface = () => styles(first(hosts('View')));
  const before = surface().backgroundColor;
  expect(surface().borderWidth).toBe(1);
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await view.rerender(
    themed(row, {
      scheme: 'dark',
      theme: (settings) => material({ ...settings, reducedMotion: true }),
      groups: [materialList, materialItem],
    }),
  );
  expect(surface().direction).toBe('rtl');
  expect(surface().backgroundColor).not.toBe(before);
  expect(screen.getByText('First result')).toBeOnTheScreen();
});

it('S11 operates the original trailing switch once without adding a row action', async () => {
  const activate = jest.fn();
  await renderThemed(
    <KiList>
      <KiListItem end={<KiSwitch onChange={activate} />}>Notifications</KiListItem>
      <KiListItem end={<KiSwitch />}>Sound</KiListItem>
    </KiList>,
    { groups: [tokens, itemTokens, switchTokens] },
  );
  const user = userEvent.setup();
  await user.press(screen.getByRole('switch', { name: 'Notifications' }));
  expect(activate.mock.calls).toEqual([[{ checked: true }]]);
  expect(screen.getByRole('switch', { name: 'Sound' })).toBeOnTheScreen();
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});

it.each(accessories)(
  'S11 activates the authored $role once through each native path',
  async ({ role, name, control, args }) => {
    const change = jest.fn();
    await renderThemed(
      <KiList>
        <KiListItem end={control(change)}>{name}</KiListItem>
      </KiList>,
      accessoryTheme,
    );
    expect(screen.queryByRole('link')).toBeNull();
    for (const [, press] of activationPaths) {
      change.mockClear();
      await press(screen.getByRole(role, { name }));
      expect(change.mock.calls).toEqual([args]);
    }
  },
);

it('S7 S10 composes compact padding with multiline typography and the touch floor', async () => {
  const rows = (
    <KiList selection="multiple">
      <KiListItem secondary="Design">Ana Garcia</KiListItem>
      <KiListItem>Luis Perez</KiListItem>
    </KiList>
  );
  const view = await renderThemed(rows, theme);
  const ana = () => screen.getByRole('checkbox', { name: 'Ana Garcia' });
  const detail = () => screen.getByText('Design', { includeHiddenElements: true });
  expect(styles(detail()).fontWeight).toBe(500);
  expect(styles(ana()).paddingBlock).toBe(10);
  await view.rerender(themed(rows, { ...theme, density: 'compact' }));
  expect(styles(ana()).paddingBlock).toBe(7.5);
  expect(styles(ana()).minHeight).toBeLessThan(56);
  expect(
    styles(screen.getByRole('checkbox', { name: 'Luis Perez' })).minHeight,
  ).toBeGreaterThanOrEqual(44);
  await view.rerender(
    themed(rows, {
      ...theme,
      theme: (options) => selectNativeTheme({ ...options, boldText: true }),
    }),
  );
  expect(styles(detail()).fontWeight).toBe(800);
});

it.each(['light', 'dark'] as const)(
  'S14 draws a contrasting Material 3 list frame in %s increased contrast',
  async (scheme) => {
    const select = (settings: Parameters<typeof material>[0]) =>
      material({ ...settings, increasedContrast: true });
    await renderThemed(
      <KiList label="Results">
        <KiListItem>Report</KiListItem>
      </KiList>,
      {
        scheme,
        theme: select,
        groups: [materialList, materialItem],
      },
    );
    const frame = styles(screen.getByLabelText('Results'));
    const base = select({ scheme }).tokens['ki-surface-base'];
    expect(frame.borderWidth).toBe(1);
    for (const surface of [base, String(frame.backgroundColor)]) {
      expect(formContrast(String(frame.borderColor), surface, base)).toBeGreaterThanOrEqual(3);
    }
  },
);
