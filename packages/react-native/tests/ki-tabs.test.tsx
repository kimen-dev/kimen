// @native:ki-tabs
// @native:ki-tab
// @native:ki-tab-panel
// @spec:014-ki-tabs
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, I18nManager, Platform, Pressable, Text, View } from 'react-native';
import { KiTab } from '@kimen/react-native/ki-tab';
import { KiTabPanel } from '@kimen/react-native/ki-tab-panel';
import { KiTabs } from '@kimen/react-native/ki-tabs';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialTab } from '@kimen/react-native/theme/material3/ki-tab';
import { tokens as materialPanel } from '@kimen/react-native/theme/material3/ki-tab-panel';
import { tokens as materialTabs } from '@kimen/react-native/theme/material3/ki-tabs';
import { tokens as tab } from '@kimen/react-native/theme/onmars/ki-tab';
import { tokens as panel } from '@kimen/react-native/theme/onmars/ki-tab-panel';
import { tokens as tabs } from '@kimen/react-native/theme/onmars/ki-tabs';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { hosts, state, styles } from './support.js';
import { mockScreenReaderTarget } from './overlay-support.js';

export const tabGroups = [tabs, tab, panel];

const tabList = (
  value?: string,
  disabled = false,
  change?: (detail: { value: string }) => void,
) => (
  <KiTabs
    label="Settings"
    {...(value === undefined ? {} : { value })}
    {...(change ? { onKiChange: change } : {})}
  >
    <KiTab value="email" disabled={disabled}>
      Email
    </KiTab>
    <KiTab value="alerts">Notifications</KiTab>
    <KiTab value="billing" disabled>
      Billing
    </KiTab>
    <KiTabPanel value="email">
      <Text>Email settings</Text>
    </KiTabPanel>
    <KiTabPanel value="alerts">
      <Pressable accessibilityRole="button">
        <Text>Notification settings</Text>
      </Pressable>
    </KiTabPanel>
    <KiTabPanel value="billing">
      <Text>Billing settings</Text>
    </KiTabPanel>
  </KiTabs>
);

it('S1 S2 S7 S8 S21 activates an enabled tab once and exposes only its named panel', async () => {
  const change = jest.fn();
  await renderNavigation(tabList('email', false, change), tabGroups);
  expect(
    hosts('View').find(({ props }) => props.role === 'tablist')?.props.accessibilityLabel,
  ).toBe('Settings');
  const email = screen.getByRole('tab', { name: 'Email' });
  const alerts = screen.getByRole('tab', { name: 'Notifications' });
  const billing = screen.getByRole('tab', { name: 'Billing' });
  expect(state(email).selected).toBe(true);
  await fireEvent.press(billing);
  expect(screen.queryByText('Billing settings')).toBeNull();
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(alerts);
  await fireEvent.press(alerts);
  expect(state(alerts).selected).toBe(true);
  expect(state(email).selected).toBe(false);
  expect(screen.queryByText('Email settings')).toBeNull();
  expect(screen.getByRole('button', { name: 'Notification settings' })).toBeOnTheScreen();
  const heading = screen.getByRole('header', { name: 'Notifications' });
  expect(heading).toBeOnTheScreen();
  expect(heading.queryAll((node) => node.props.accessibilityRole === 'button')).toHaveLength(0);
  expect(change.mock.calls).toEqual([[{ value: 'alerts' }]]);
});

it('S3 S12 S18 falls back to the first enabled tab and shows nothing if all are disabled', async () => {
  const view = await renderNavigation(tabList('unknown'), tabGroups);
  expect(state(screen.getByRole('tab', { name: 'Email' })).selected).toBe(true);
  await view.rerender(navigationThemed(tabList('email', true), tabGroups));
  expect(state(screen.getByRole('tab', { name: 'Notifications' })).selected).toBe(true);
  await view.rerender(
    navigationThemed(
      <KiTabs>
        <KiTab value="email" disabled>
          Email
        </KiTab>
        <KiTabPanel value="email">
          <Text>Email settings</Text>
        </KiTabPanel>
      </KiTabs>,
      tabGroups,
    ),
  );
  expect(screen.getByRole('tab', { name: 'Email' }).props.focusable).toBe(false);
  expect(state(screen.getByRole('tab', { name: 'Email' })).selected).toBe(false);
  expect(screen.queryByText('Email settings')).toBeNull();
});

it('S4 S5 S6 S13 S14 S15 S16 S17 exposes ordered focus targets, with immediate panels only on activation', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await renderNavigation(tabList('email'), tabGroups);
  const items = screen.getAllByRole('tab');
  expect(items.map((item) => item.props.focusable)).toEqual([true, true, false]);
  const alerts = screen.getByRole('tab', { name: 'Notifications' });
  await fireEvent(alerts, 'focus');
  expect(screen.getByText('Email settings')).toBeOnTheScreen();
  await fireEvent(alerts, 'accessibilityTap');
  expect(screen.getByRole('button', { name: 'Notification settings' })).toBeOnTheScreen();
  expect(screen.queryByText('Email settings')).toBeNull();
  expect(screen.getByRole('header', { name: 'Notifications' })).toBeOnTheScreen();
});

it('S9 S10 S11 resolves brand and scheme tokens while respecting RTL order', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const view = await renderNavigation(tabList(), tabGroups, { scheme: 'dark' });
  const darkInk = styles(screen.getByText('Email')).color;
  expect(styles(screen.getByRole('tab', { name: 'Email' })).direction).toBe('rtl');
  const [email, notifications] = screen.getAllByRole('tab');
  expect(email).toHaveAccessibleName('Email');
  expect(notifications).toHaveAccessibleName('Notifications');
  await view.rerender(navigationThemed(tabList(), tabGroups, { scheme: 'light' }));
  expect(styles(screen.getByText('Email')).color).not.toBe(darkInk);
  const onmarsInk = styles(screen.getByText('Email')).color;
  await view.rerender(
    navigationThemed(tabList(), [materialTab, materialPanel, materialTabs], {
      theme: material,
      scheme: 'light',
    }),
  );
  expect(styles(screen.getByText('Email')).color).not.toBe(onmarsInk);
});

it('S3 retains keyed selection when a value changes and falls back when an active tab is removed', async () => {
  const roster = (active: string | null) => (
    <KiTabs value="alerts">
      <KiTab key="email" value="email">
        Email
      </KiTab>
      {active && (
        <KiTab key="alerts" value={active}>
          Notifications
        </KiTab>
      )}
    </KiTabs>
  );
  const view = await renderNavigation(roster('alerts'), tabGroups);
  await view.rerender(navigationThemed(roster('news'), tabGroups));
  expect(state(screen.getByRole('tab', { name: 'Notifications' })).selected).toBe(true);
  await view.rerender(navigationThemed(roster(null), tabGroups));
  expect(state(screen.getByRole('tab', { name: 'Email' })).selected).toBe(true);
});

it('S8 S15 names the active panel for VoiceOver and keeps its controls separately reachable', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await renderNavigation(tabList('email'), tabGroups);
  expect(screen.getByRole('tab', { name: 'Email' })).toBeSelected();
  const passive = screen.getByRole('header', { name: 'Email' });
  expect(passive).toHaveProp('focusable', false);
  expect(screen.getByText('Email settings')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('tab', { name: 'Notifications' }));
  expect(screen.queryByRole('header', { name: 'Email' })).toBeNull();
  expect(screen.getByRole('header', { name: 'Notifications' })).toHaveProp('focusable', false);
  expect(screen.getByRole('button', { name: 'Notification settings' })).toBeOnTheScreen();
});

it('S6 S15 links Android forward focus from the selected tab to its passive panel', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const prototype = (View as unknown as { prototype: object }).prototype;
  const previous = Object.getOwnPropertyDescriptor(prototype, 'canonical');
  const panelTag = 481;
  Object.defineProperty(prototype, 'canonical', {
    configurable: true,
    get(this: { props: { accessibilityLabel?: string; accessibilityRole?: string } }) {
      return this.props.accessibilityLabel === 'Email' && this.props.accessibilityRole !== 'tab'
        ? { nativeTag: panelTag }
        : undefined;
    },
  });
  try {
    await renderNavigation(tabList('email'), tabGroups);
    const email = screen.getByRole('tab', { name: 'Email' });
    const notifications = screen.getByRole('tab', { name: 'Notifications' });
    const heading = hosts('View').find(
      ({ props }) => props.accessibilityLabel === 'Email' && props.accessibilityRole !== 'tab',
    );
    expect(heading).toHaveProp('focusable', true);
    expect(email).toHaveProp('nextFocusForward', panelTag);
    expect(notifications.props.nextFocusForward).toBeUndefined();
    await fireEvent.press(notifications);
    expect(email.props.nextFocusForward).toBeUndefined();
    expect(notifications.props.nextFocusForward).toBeUndefined();
    expect(screen.getByRole('button', { name: 'Notification settings' })).toBeOnTheScreen();
    await fireEvent.press(email);
    expect(email).toHaveProp('nextFocusForward', panelTag);
  } finally {
    if (previous) Object.defineProperty(prototype, 'canonical', previous);
    else Reflect.deleteProperty(prototype, 'canonical');
  }
});

it('S4 S13 S16 maps native directional focus around disabled tabs without selection', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const { restore, nativeTag } = mockScreenReaderTarget('Notifications');
  try {
    const view = await renderNavigation(tabList('email'), tabGroups);
    const email = screen.getByRole('tab', { name: 'Email' });
    const notifications = screen.getByRole('tab', { name: 'Notifications' });
    expect(email).toHaveProp('nextFocusRight', nativeTag);
    expect(email).toHaveProp('nextFocusLeft', nativeTag);
    await fireEvent(notifications, 'focus');
    expect(email).toBeSelected();
    expect(notifications).not.toBeSelected();
    expect(screen.getByText('Email settings')).toBeOnTheScreen();
    jest.replaceProperty(I18nManager, 'isRTL', true);
    await view.rerender(navigationThemed(tabList('email'), tabGroups));
    expect(email).toHaveProp('nextFocusLeft', nativeTag);
  } finally {
    restore();
  }
});

it('S5 S6 keeps the active panel through forward and backward Android traversal until activation', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const change = jest.fn();
  await renderNavigation(tabList(undefined, false, change), tabGroups);
  const email = screen.getByRole('tab', { name: 'Email' });
  const alerts = screen.getByRole('tab', { name: 'Notifications' });
  for (const tab of [email, alerts, email]) {
    await fireEvent(tab, 'focus');
    expect(email).toBeSelected();
    expect(alerts).not.toBeSelected();
    expect(screen.getByText('Email settings')).toBeOnTheScreen();
    expect(change).not.toHaveBeenCalled();
    await fireEvent(tab, 'blur');
  }
  await fireEvent.press(alerts);
  expect(alerts).toBeSelected();
  expect(change).toHaveBeenCalledTimes(1);
});

it('S9 uses medium tab metrics for unknown sizes and keeps the primary indicator at the target bottom', async () => {
  await renderNavigation(
    <KiTabs size={'unknown' as 'md'}>
      <KiTab value="email">Email</KiTab>
    </KiTabs>,
    tabGroups,
  );
  const selected = screen.getByRole('tab', { name: 'Email' });
  expect(styles(selected).minHeight).toBe(44);
  expect(styles(screen.getByText('Email')).fontSize).toBe(13);
  expect(
    selected.queryAll(
      (node) =>
        styles(node).position === 'absolute' &&
        styles(node).height === 3 &&
        node.parent !== null &&
        styles(node.parent).flexGrow === 1,
    ),
  ).toHaveLength(1);
});

it('S9 uses reading typography and compact spacing in a plain panel', async () => {
  await renderNavigation(
    <KiTabPanel value="email" testID="panel">
      Email delivery preferences
    </KiTabPanel>,
    tabGroups,
    { density: 'compact' },
  );
  expect(styles(screen.getByText('Email delivery preferences'))).toMatchObject({
    fontSize: 15,
    fontWeight: 500,
    lineHeight: 24,
  });
  expect(styles(screen.getByTestId('panel')).paddingInline).toBe(7.5);
});
