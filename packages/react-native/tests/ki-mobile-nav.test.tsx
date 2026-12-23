// @native:ki-mobile-nav
// @native:ki-mobile-nav-item
// @spec:119-ki-mobile-nav
import { KiIcon } from '@kimen/react-native/ki-icon';
import { forwardRef, memo } from 'react';
import { iconAccessibilityMarker, isAccessibilityIcon } from '../src/icon-accessibility.js';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { KiMobileNav } from '@kimen/react-native/ki-mobile-nav';
import { KiMobileNavItem } from '@kimen/react-native/ki-mobile-nav-item';
import { tokens as bar } from '@kimen/react-native/theme/onmars/ki-mobile-nav';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-mobile-nav-item';
import { tokens as materialCounter } from '@kimen/react-native/theme/material3/ki-counter';
import { tokens as counter } from '@kimen/react-native/theme/onmars/ki-counter';
import { tokens as materialBar } from '@kimen/react-native/theme/material3/ki-mobile-nav';
import { tokens as materialItem } from '@kimen/react-native/theme/material3/ki-mobile-nav-item';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Keyboard, Linking, Platform, ScrollView, Text, View } from 'react-native';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { first, state, styles } from './support.js';

const tablist = () => first(screen.container.queryAll(({ props }) => props.role === 'tablist'));

const tabs = ['Home', 'Search', 'Inbox', 'Saved', 'Profile'];
function destinations(active = 'Home') {
  return tabs.map((label) => (
    <KiMobileNavItem
      key={label}
      iconName="circle"
      current={label === active}
      href={`/app/${label}`}
      count={label === 'Inbox' ? 123 : undefined}
    >
      {label}
    </KiMobileNavItem>
  ));
}

it('S1 S4 S5 S11 S13 S14 gives each destination one 48 dp target with its name, count and selected state', async () => {
  const route = jest.fn();
  const view = await renderNavigation(
    <KiMobileNav label="Main" onDestinationSelect={route}>
      {destinations()}
    </KiMobileNav>,
    [bar, item, counter],
  );
  const list = screen.getAllByRole('tab');
  expect(list).toHaveLength(5);
  expect(screen.getByLabelText('Main').props.focusable).toBe(false);
  for (const tab of list) {
    expect(styles(tab).minHeight).toBeGreaterThanOrEqual(48);
    expect(styles(tab).minWidth).toBeGreaterThanOrEqual(48);
  }
  expect(tablist().props.accessible).toBe(false);
  expect(styles(tablist()).minHeight).toBe(56);
  const home = screen.getByRole('tab', { name: 'Home' });
  const inbox = screen.getByRole('tab', { name: 'Inbox' });
  expect(state(home).selected).toBe(true);
  expect(inbox.props.accessibilityValue).toEqual({ text: '123 new' });
  const badge = screen.getByText('99+', { includeHiddenElements: true });
  if (!badge.parent) throw new Error('Expected the decorative counter');
  expect(styles(badge.parent).backgroundColor).toBe('#cc1b48');
  // The counter starts where the 20 dp glyph ends instead of covering it.
  expect(inbox.queryAll((node) => node.type === 'View').map(styles)).toContainEqual(
    expect.objectContaining({ position: 'absolute', start: expect.closeTo(55 / 3) }),
  );
  expect(styles(inbox).paddingTop).toBeUndefined();
  expect(inbox.queryAll((node) => node.props.children === '99+')).toHaveLength(1);
  await fireEvent(inbox, 'focus');
  expect(state(home).selected).toBe(true);
  await fireEvent(inbox, 'accessibilityTap');
  expect(route).toHaveBeenCalledTimes(1);
  expect(route).toHaveBeenCalledWith('/app/Inbox');
  expect(state(inbox).selected).toBe(false);
  await view.rerender(
    navigationThemed(
      <KiMobileNav onDestinationSelect={route}>{destinations('Inbox')}</KiMobileNav>,
      [bar, item, counter],
    ),
  );
  expect(state(screen.getByRole('tab', { name: 'Inbox' })).selected).toBe(true);
  expect(route).toHaveBeenCalledTimes(1);
});

it('S3 restores the current destination after the keyboard hides', async () => {
  const subscriptions = new Map<string, () => void>();
  const original = Keyboard.addListener.bind(Keyboard);
  jest.spyOn(Keyboard, 'addListener').mockImplementation((event, listener) => {
    subscriptions.set(event, () =>
      listener({ endCoordinates: { height: 240 } } as Parameters<typeof listener>[0]),
    );
    return original(event, listener);
  });
  await renderNavigation(<KiMobileNav>{destinations('Inbox')}</KiMobileNav>, [bar, item, counter]);
  await act(() => subscriptions.get('keyboardDidShow')?.());
  expect(screen.queryAllByRole('tab')).toHaveLength(0);
  await act(() => subscriptions.get('keyboardDidHide')?.());
  expect(state(screen.getByRole('tab', { name: 'Inbox' })).selected).toBe(true);
});

it('S2 S6 S7 S8 S9 S10 S11 S15 adapts the floating bar and destination paint across themes', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const content = <KiMobileNav variant="floating">{destinations()}</KiMobileNav>;
  const view = await renderNavigation(content, [bar, item, counter], {
    scheme: 'dark',
    tokens: { 'ki-mobile-nav-item-current-bg': 'yellow', 'ki-mobile-nav-item-active-bg': 'orange' },
  });
  const home = screen.getByRole('tab', { name: 'Home' });
  expect(styles(home).backgroundColor).toBe('yellow');
  const search = screen.getByRole('tab', { name: 'Search' });
  await fireEvent(search, 'hoverIn');
  expect(styles(search).backgroundColor).toBe('orange');
  expect(styles(tablist()).direction).toBe('rtl');
  expect(styles(tablist()).borderColor).toBe('rgba(255, 250, 240, 0.10)');
  expect(styles(tablist()).boxShadow).toBeDefined();
  await view.rerender(
    navigationThemed(content, [materialBar, materialItem, materialCounter], { theme: material }),
  );
  expect(styles(tablist()).minHeight).toBe(64);
  expect(styles(tablist()).borderColor).toBe('#e7e0ec');
  expect(
    screen
      .getAllByRole('tab')[0]
      ?.queryAll((node) => styles(node).minWidth === 56 && styles(node).minHeight === 28).length,
  ).toBeGreaterThan(0);
  expect(styles(tablist()).borderRadius).toBeGreaterThan(14);
  expect(styles(screen.getByRole('tab', { name: 'Home' })).backgroundColor).toBeUndefined();
});

it('S12 hands absolute destinations to the host without opening Linking', async () => {
  const route = jest.fn();
  const open = jest.spyOn(Linking, 'openURL');
  await renderNavigation(
    <KiMobileNav onDestinationSelect={route}>
      <KiMobileNavItem href="HTTPS://example.com" iconName="circle">
        Docs
      </KiMobileNavItem>
    </KiMobileNav>,
    [bar, item],
  );
  await fireEvent.press(screen.getByRole('tab', { name: 'Docs' }));
  expect(route).toHaveBeenCalledWith('https://example.com');
  expect(open).not.toHaveBeenCalled();
});

it('S5 S14 names an Inbox tab with count and an unregistered glyph but no exposed content', async () => {
  await renderNavigation(
    <KiMobileNav>
      <KiMobileNavItem href="/inbox" iconName="missing-example" count={3} />
    </KiMobileNav>,
    [bar, item, counter],
  );
  const inbox = screen.getByRole('tab', { name: /inbox/i });
  expect(inbox).toHaveAccessibilityValue({ text: '3 new' });
});

it('S5 S7 S11 S14 keeps names and scaled RTL targets with visible, explicit, or fallback content', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const scaled: typeof onmars = (settings) => onmars({ ...settings, fontScale: 2 });
  function Composed() {
    return <Text allowFontScaling>Settings</Text>;
  }
  await renderNavigation(
    <KiMobileNav>
      <KiMobileNavItem
        iconName="missing-example"
        href="/settings"
        accessibilityLabel="Settings destination"
      >
        <Composed />
      </KiMobileNavItem>
      <KiMobileNavItem iconName="missing-example" href="/docs" accessibilityLabel="Explicit name">
        Docs
      </KiMobileNavItem>
      <KiMobileNavItem
        iconName="missing-example"
        href="/inbox"
        count={3}
        countLabel="{count} nuevos"
        fallbackLabel="Bandeja de entrada"
      >
        <KiIcon name="missing-tab-content" label="Unavailable icon" />
      </KiMobileNavItem>
    </KiMobileNav>,
    [bar, item, counter, icon],
    { theme: scaled },
  );
  const tabs = screen.getAllByRole('tab');
  expect(tabs[0]).toHaveAccessibleName('Settings destination');
  expect(tabs[1]).toHaveAccessibleName('Explicit name');
  expect(tabs[2]).toHaveAccessibleName('Bandeja de entrada');
  expect(tabs[2]).toHaveAccessibilityValue({ text: '3 nuevos' });
  for (const tab of tabs) expect(styles(tab)).toMatchObject({ minWidth: 48, minHeight: 48 });
  expect(styles(tablist())).toMatchObject({ direction: 'rtl', flexWrap: 'wrap' });
  expect(screen.getByText('Settings').props.allowFontScaling).toBe(true);
  expect(styles(first(tabs.slice(2))).paddingTop).toBeUndefined();
});

it('S5 S14 uses the fallback for a memoized glyph that renders nothing', async () => {
  const WrappedIcon = memo(KiIcon);
  await renderNavigation(
    <KiMobileNav>
      <KiMobileNavItem iconName="" href="/inbox" fallbackLabel="Open Inbox">
        <WrappedIcon name="unregistered-review-glyph" label="Inbox glyph" />
      </KiMobileNavItem>
      <KiMobileNavItem iconName="" href="/library" fallbackLabel="Open Library">
        <Text>Library</Text>
      </KiMobileNavItem>
    </KiMobileNav>,
    [bar, item, icon],
  );
  expect(screen.queryByLabelText('Inbox glyph')).toBeNull();
  expect(screen.getByRole('tab', { name: 'Open Inbox' })).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: 'Library' })).toBeOnTheScreen();
});

it('S5 S14 names an Android tab from text inside skipped layout wrappers', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderNavigation(
    <KiMobileNav>
      <KiMobileNavItem href="/inbox" iconName="">
        <View importantForAccessibility="no" accessibilityLabel="Layout">
          <ScrollView>
            <Text>Inbox</Text>
          </ScrollView>
        </View>
      </KiMobileNavItem>
    </KiMobileNav>,
    [bar, item],
  );
  expect(screen.getByText('Inbox')).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: 'Inbox' })).toBeOnTheScreen();
});

it('S5 S14 uses the native name of a custom caption and falls back for an empty tab', async () => {
  function InboxCaption() {
    return <Text>Inbox</Text>;
  }
  await renderNavigation(
    <KiMobileNav>
      <KiMobileNavItem href="/inbox" iconName="">
        <InboxCaption />
      </KiMobileNavItem>
      <KiMobileNavItem href="/archive" iconName="" />
    </KiMobileNav>,
    [bar, item],
  );
  expect(screen.getByRole('tab', { name: 'Inbox' })).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: 'Destination /archive' })).toBeOnTheScreen();
});

it('S5 S14 recognizes the icon marker through memo and forwardRef', () => {
  const renderIcon = Object.assign(() => null, { [iconAccessibilityMarker]: true });
  expect(isAccessibilityIcon(memo(forwardRef(renderIcon)))).toBe(true);
  expect(isAccessibilityIcon(memo(forwardRef(() => null)))).toBe(false);
});

it('S16 applies mobile destination density within the native touch minimum', async () => {
  const subject = <KiMobileNav variant="floating">{destinations()}</KiMobileNav>;
  const view = await renderNavigation(subject, [bar, item, counter], { density: 'compact' });
  const targets = () => screen.getAllByRole('tab').map((tab) => styles(tab).minHeight);
  expect(targets()).toEqual([44, 44, 44, 44, 44]);
  await view.rerender(navigationThemed(subject, [bar, item, counter], { density: 'touch' }));
  expect(targets()).toEqual([52, 52, 52, 52, 52]);
});
