// @native:ki-tabs
// @spec:284-react-native-navigation
import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { KiTab } from '@kimen/react-native/ki-tab';
import { KiTabPanel } from '@kimen/react-native/ki-tab-panel';
import { KiTabs } from '@kimen/react-native/ki-tabs';
import { tokens as tab } from '@kimen/react-native/theme/onmars/ki-tab';
import { tokens as panel } from '@kimen/react-native/theme/onmars/ki-tab-panel';
import { tokens as tabs } from '@kimen/react-native/theme/onmars/ki-tabs';
import { renderNavigation } from './navigation-support.js';
import { state } from './support.js';

it('S1 focus on an unselected native tab leaves the current panel open', async () => {
  await renderNavigation(
    <KiTabs>
      <KiTab value="email">Email</KiTab>
      <KiTab value="notifications">Notifications</KiTab>
      <KiTabPanel value="email">
        <Text>Email settings</Text>
      </KiTabPanel>
      <KiTabPanel value="notifications">
        <Text>Notification settings</Text>
      </KiTabPanel>
    </KiTabs>,
    [tab, panel, tabs],
  );
  await fireEvent(screen.getByRole('tab', { name: 'Notifications' }), 'focus');
  expect(state(screen.getByRole('tab', { name: 'Email' })).selected).toBe(true);
  expect(screen.getByText('Email settings')).toBeOnTheScreen();
  expect(screen.queryByText('Notification settings')).toBeNull();
});
