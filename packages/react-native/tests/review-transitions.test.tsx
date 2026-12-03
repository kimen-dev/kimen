import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { KiAccordion } from '@kimen/react-native/ki-accordion';
import { KiDetails } from '@kimen/react-native/ki-details';
import { KiTab } from '@kimen/react-native/ki-tab';
import { KiTabPanel } from '@kimen/react-native/ki-tab-panel';
import { KiTabs } from '@kimen/react-native/ki-tabs';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { navigationGroups } from './review-support.js';
import { state } from './support.js';

const detail = (props: Parameters<typeof KiDetails>[0] = {}) => (
  <KiDetails summary="Exports" {...props}>
    <Text>CSV</Text>
  </KiDetails>
);
const tabs = (props: Parameters<typeof KiTabs>[0] = {}, late = false) => (
  <KiTabs {...props}>
    <KiTab key="email" value="email">
      Email
    </KiTab>
    <KiTab key="alerts" value="alerts">
      Alerts
    </KiTab>
    {late && (
      <KiTab key="late" value="late">
        Late
      </KiTab>
    )}
    <KiTabPanel value="alerts">
      <Text>Notification settings</Text>
    </KiTabPanel>
  </KiTabs>
);
const tab = (name: string) => screen.getByRole('tab', { name });

it('R3 an authored false silently resets an already open uncontrolled disclosure', async () => {
  const notify = jest.fn();
  const view = await renderNavigation(detail({ onKiToggle: notify }), navigationGroups);
  await fireEvent.press(screen.getByRole('button'));
  expect(screen.getByText('CSV')).toBeOnTheScreen();
  await view.rerender(
    navigationThemed(detail({ open: false, onKiToggle: notify }), navigationGroups),
  );
  expect(screen.queryByText('CSV')).toBeNull();
  expect(notify.mock.calls).toEqual([[{ open: true }]]);
});

it('R3 an authored empty value silently resets an already selected uncontrolled tab', async () => {
  const notify = jest.fn();
  const view = await renderNavigation(tabs({ onKiChange: notify }), navigationGroups);
  await fireEvent.press(tab('Alerts'));
  await view.rerender(navigationThemed(tabs({ value: '', onKiChange: notify }), navigationGroups));
  expect(state(tab('Email')).selected).toBe(true);
  expect(notify.mock.calls).toEqual([[{ value: 'alerts' }]]);
});

it('R3 activating the selected fallback settles a pending request without emitting', async () => {
  const notify = jest.fn();
  const view = await renderNavigation(
    tabs({ value: 'late', onKiChange: notify }),
    navigationGroups,
  );
  await fireEvent.press(tab('Email'));
  await view.rerender(
    navigationThemed(tabs({ value: 'late', onKiChange: notify }, true), navigationGroups),
  );
  expect(state(tab('Email')).selected).toBe(true);
  expect(notify).not.toHaveBeenCalled();
});

it('R4 tab notifications observe the committed panel and coalesce repeated activation', async () => {
  const observed = jest.fn();
  const notify = jest.fn(() =>
    observed(state(tab('Alerts')).selected, screen.queryByText('Notification settings') !== null),
  );
  await renderNavigation(tabs({ onKiChange: notify }), navigationGroups);
  await act(async () => {
    await fireEvent.press(tab('Alerts'));
    await fireEvent.press(tab('Alerts'));
  });
  expect(notify.mock.calls).toEqual([[{ value: 'alerts' }]]);
  expect(observed.mock.calls).toEqual([[true, true]]);
});

it('R4 disclosure notifications observe both committed exclusive peers', async () => {
  const observed = jest.fn();
  const callback =
    (name: string) =>
    ({ open }: { open: boolean }) =>
      observed(
        name,
        open,
        state(screen.getByRole('button', { name: 'Exports' })).expanded,
        state(screen.getByRole('button', { name: 'Permissions' })).expanded,
      );
  await renderNavigation(
    <KiAccordion exclusive>
      <KiDetails open summary="Permissions" onKiToggle={callback('Permissions')} />
      {detail({ onKiToggle: callback('Exports') })}
    </KiAccordion>,
    navigationGroups,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Exports' }));
  expect(observed.mock.calls).toEqual([
    ['Permissions', false, true, false],
    ['Exports', true, true, false],
  ]);
});
