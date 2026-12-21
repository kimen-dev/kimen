// @native:ki-tab
// @native:ki-tab-panel
// @spec:113-tabs-variants
import { increasedTheme } from './visual-contrast.fixture.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Text } from 'react-native';
import { KiTab } from '@kimen/react-native/ki-tab';
import { KiTabPanel } from '@kimen/react-native/ki-tab-panel';
import { KiTabs } from '@kimen/react-native/ki-tabs';
import { tokens as tab } from '@kimen/react-native/theme/onmars/ki-tab';
import { tokens as panel } from '@kimen/react-native/theme/onmars/ki-tab-panel';
import { tokens as tabs } from '@kimen/react-native/theme/onmars/ki-tabs';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { first, hosts, state, styles } from './support.js';

const groups = [tabs, tab, panel];
const icon = <Text accessibilityLabel="Mail graphic">*</Text>;
const roster = (variant: 'primary' | 'secondary', iconLayout?: 'stacked' | 'inline') => (
  <KiTabs variant={variant} {...(iconLayout ? { iconLayout } : {})}>
    <KiTab value="inbox" icon={icon}>
      Inbox
    </KiTab>
    <KiTab value="drafts" disabled>
      Drafts
    </KiTab>
    <KiTab value="sent">Sent</KiTab>
    <KiTabPanel value="inbox">
      <Text>Inbox panel</Text>
    </KiTabPanel>
    <KiTabPanel value="sent">
      <Text>Sent panel</Text>
    </KiTabPanel>
  </KiTabs>
);

it('S1 S6 S7 uses variant and authored icon layout and token-backed indicators', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const options = {
    tokens: {
      'ki-tab-indicator-color': '#441155',
      'ki-tab-primary-indicator-height': 5,
      'ki-tab-secondary-indicator-height': 3,
    },
  } as const;
  const view = await renderNavigation(roster('primary'), groups, options);
  const labelLayout = () =>
    styles(first([screen.getByText('Inbox').parent].flatMap((node) => (node ? [node] : []))));
  const indicator = () =>
    styles(first(hosts('View').filter((node) => styles(node).backgroundColor === '#441155')));
  expect(labelLayout().flexDirection).toBe('column');
  expect(indicator()).toMatchObject({ height: 5, borderStartStartRadius: expect.any(Number) });
  await view.rerender(navigationThemed(roster('secondary'), groups, options));
  expect(labelLayout()).toMatchObject({ flexDirection: 'row', direction: 'rtl' });
  expect(indicator()).toMatchObject({ height: 3, alignSelf: 'stretch' });
  await view.rerender(navigationThemed(roster('primary', 'inline'), groups, options));
  expect(labelLayout().flexDirection).toBe('row');
  await view.rerender(navigationThemed(roster('secondary', 'stacked'), groups, options));
  expect(labelLayout().flexDirection).toBe('column');
});

it('S8 keeps the stacked icon tab taller than the inline icon tab', async () => {
  const view = await renderNavigation(roster('primary', 'stacked'), groups);
  const height = () => styles(screen.getByRole('tab', { name: 'Inbox' })).minHeight as number;
  const stacked = height();
  await view.rerender(navigationThemed(roster('primary', 'inline'), groups));
  const inline = height();
  expect(stacked).toBe(64);
  expect(stacked).toBeGreaterThan(inline);
  expect(screen.getByText('Inbox')).toBeOnTheScreen();
});

it('S2 S3 S4 keeps icons decorative and excludes icon-only tabs from selection', async () => {
  const view = await renderNavigation(roster('primary'), groups);
  expect(screen.getByRole('tab', { name: 'Inbox' })).toBeOnTheScreen();
  expect(screen.queryByLabelText('Mail graphic')).toBeNull();
  expect(screen.getByRole('header', { name: 'Inbox' })).toBeOnTheScreen();
  expect(screen.getAllByRole('tab').map((item) => item.props.focusable)).toEqual([
    true,
    false,
    true,
  ]);
  await fireEvent.press(screen.getByRole('tab', { name: 'Sent' }));
  expect(screen.getByText('Sent panel')).toBeOnTheScreen();
  await view.rerender(
    navigationThemed(
      <KiTabs value="inbox">
        <KiTab value="inbox" icon={icon} />
        <KiTab value="sent">Sent</KiTab>
        <KiTabPanel value="inbox">
          <Text>Inbox panel</Text>
        </KiTabPanel>
      </KiTabs>,
      groups,
    ),
  );
  expect(state(screen.getByRole('tab', { name: 'Sent' })).selected).toBe(true);
  expect(screen.queryByText('Inbox panel')).toBeNull();
});

it.each(['primary', 'secondary'] as const)(
  'S5 distinguishes the selected %s tab by both its indicator and ink in increased contrast',
  async (variant) => {
    await renderNavigation(roster(variant), groups, { theme: increasedTheme });
    const sent = screen.getByRole('tab', { name: 'Sent' });
    await fireEvent.press(sent);
    const palette = tab.select({ increasedContrast: true });
    const indicatorInk = palette['ki-tab-indicator-color'];
    const indicator = (label: string) =>
      screen
        .getByRole('tab', { name: label })
        .queryAll((node) => styles(node).backgroundColor === indicatorInk);
    expect(indicator('Sent')).toHaveLength(1);
    expect(indicator('Inbox')).toHaveLength(0);
    expect(styles(screen.getByText('Sent')).color).not.toBe(
      styles(screen.getByText('Inbox')).color,
    );
  },
);
