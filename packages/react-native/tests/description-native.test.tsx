// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import { Text } from 'react-native';

import { KiDescription } from '@kimen/react-native/ki-description';
import { KiDescriptionList } from '@kimen/react-native/ki-description-list';
import { KiLink } from '@kimen/react-native/ki-link';
import { tokens as description } from '@kimen/react-native/theme/onmars/ki-description';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-description-list';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { renderThemed } from './support.js';

it('S2 leaves the term readable and the rich value independently accessible', async () => {
  const route = jest.fn();
  await renderThemed(
    <KiDescriptionList label="Deployment">
      <KiDescription name="Run">
        <KiLink href="/logs">View logs</KiLink>
      </KiDescription>
    </KiDescriptionList>,
    { groups: [description, list, link], onNavigate: route },
  );
  expect(screen.getByText('Run')).toBeOnTheScreen();
  await userEvent.setup().press(screen.getByRole('link', { name: 'View logs' }));
  expect(route.mock.calls).toEqual([['/logs']]);
});

it('S2 leaves a nested inline link visible to assistive technology and independently operable', async () => {
  const activate = jest.fn();
  await renderThemed(
    <KiDescriptionList label="Deployment">
      <KiDescription name="Logs">
        <Text>
          See{' '}
          <Text>
            <Text role="link" accessibilityLabel="Open logs" onPress={activate}>
              details
            </Text>
          </Text>
        </Text>
      </KiDescription>
    </KiDescriptionList>,
    { groups: [description, list] },
  );
  expect(screen.getByText('Logs')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Logs: See details')).toBeNull();
  const link = screen.getByLabelText('Open logs');
  expect(link.props.role).toBe('link');
  await fireEvent.press(link);
  expect(activate).toHaveBeenCalledTimes(1);
});
