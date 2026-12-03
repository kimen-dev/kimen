import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { KiDetails } from '@kimen/react-native/ki-details';
import { KiPageHeader } from '@kimen/react-native/ki-page-header';
import { KiTab } from '@kimen/react-native/ki-tab';
import { KiTabPanel } from '@kimen/react-native/ki-tab-panel';
import { KiTabs } from '@kimen/react-native/ki-tabs';
import { renderNavigation } from './navigation-support.js';
import { navigationGroups } from './review-support.js';
import { styles } from './support.js';

it('R1 styles scalar and fragmented page-header slots without dropping authored elements', async () => {
  await renderNavigation(
    <KiPageHeader
      heading="Workspace"
      meta="Owner"
      actions={
        <>
          {['Save', 2]}
          <Text>Cancel</Text>
        </>
      }
    />,
    navigationGroups,
    { tokens: { 'ki-page-header-detail-fg': '#195064' } },
  );
  expect(styles(screen.getByText('Owner')).color).toBe('#195064');
  expect(screen.getByText('Save2')).toBeOnTheScreen();
  expect(screen.getByText('Cancel')).toBeOnTheScreen();
});

it('R1 wraps tab decorations and fragmented panel text inside themed text', async () => {
  await renderNavigation(
    <KiTabs>
      <KiTab value="inbox" start="+" end={<>{['Draft', 2]}</>} icon="*">
        Inbox
      </KiTab>
      <KiTabPanel value="inbox">
        {['New ', <>messages</>, <Text key="authored">Archive</Text>]}
      </KiTabPanel>
    </KiTabs>,
    navigationGroups,
    { tokens: { 'ki-tab-panel-fg': '#145124' } },
  );
  expect(screen.getByRole('tab', { name: 'Inbox' })).toBeOnTheScreen();
  expect(screen.getByText('+', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('Draft2', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('*', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(styles(screen.getByText('New messages')).color).toBe('#145124');
  expect(screen.getByText('Archive')).toBeOnTheScreen();
});

it('R1 safely mounts translated disclosure text while collapsed and styles it when expanded', async () => {
  await renderNavigation(
    <KiDetails summarySlot={<>Export{[' ', 'settings']}</>}>
      {['Download ', <>CSV</>, <Text key="other">or JSON</Text>]}
    </KiDetails>,
    navigationGroups,
    { tokens: { 'ki-details-body-fg': '#2d5612' } },
  );
  expect(screen.queryByText('Download CSV')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Export settings' }));
  expect(styles(screen.getByText('Download CSV')).color).toBe('#2d5612');
  expect(screen.getByText('or JSON')).toBeOnTheScreen();
});
