import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { KiTab } from '@kimen/react-native/ki-tab';
import { KiTabPanel } from '@kimen/react-native/ki-tab-panel';
import { KiTabs } from '@kimen/react-native/ki-tabs';
import { renderNavigation } from './navigation-support.js';
import { navigationGroups } from './review-support.js';
import { hosts, state } from './support.js';

function LocalizedInboxLabel() {
  return <Text>Bandeja de entrada</Text>;
}

it('R7 a composed icon tab uses the authored accessibility label for selection and the panel', async () => {
  await renderNavigation(
    <KiTabs value="inbox">
      <KiTab value="inbox" icon={<Text>✉</Text>} accessibilityLabel="Bandeja de entrada">
        <LocalizedInboxLabel />
      </KiTab>
      <KiTab value="sent">Enviados</KiTab>
      <KiTabPanel value="inbox">
        <Text>Mensajes recibidos</Text>
      </KiTabPanel>
    </KiTabs>,
    navigationGroups,
  );
  const tab = screen.getByRole('tab', { name: 'Bandeja de entrada' });
  expect(state(tab).selected).toBe(true);
  expect(screen.getByText('Mensajes recibidos')).toBeOnTheScreen();
  expect(
    hosts('View').some(
      ({ props }) => props.role === 'tabpanel' && props.accessibilityLabel === 'Bandeja de entrada',
    ),
  ).toBe(true);
});

it('verification 1 literal fragments name and enable an icon tab and its panel', async () => {
  await renderNavigation(
    <KiTabs value="inbox">
      <KiTab value="inbox" icon={<Text>✉</Text>}>
        <>Inbox{[' ', <>updates</>]}</>
      </KiTab>
      <KiTab value="sent">Sent</KiTab>
      <KiTabPanel value="inbox">
        <Text>New messages</Text>
      </KiTabPanel>
    </KiTabs>,
    navigationGroups,
  );
  expect(state(screen.getByRole('tab', { name: 'Inbox updates' })).selected).toBe(true);
  expect(screen.getByText('New messages')).toBeOnTheScreen();
  expect(
    hosts('View').filter(({ props }) => props.accessibilityLabel === 'Inbox updates'),
  ).toHaveLength(2);
});
