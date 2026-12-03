// @spec:308-react-native-ai-conversation
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiConversationList } from '@kimen/react-native/ki-conversation-list';
import { KiMessage } from '@kimen/react-native/ki-message';
import { tokens as history } from '@kimen/react-native/theme/onmars/ki-conversation-list';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, TextInput, View } from 'react-native';
import { messageGroups } from './message-support.js';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { action } from './overlay-support.js';
import { announce } from './support.js';

it('S1 announces an arriving reply without moving focus out of the draft', async () => {
  const spoken = announce();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const chat = (arrived: boolean) => (
    <View>
      <KiConversation>
        <KiMessage key="first" messageRole="user">
          Build status?
        </KiMessage>
        {arrived && <KiMessage key="second">Build ready</KiMessage>}
      </KiConversation>
      <TextInput accessibilityLabel="Draft" defaultValue="Thanks" />
    </View>
  );
  const view = await renderNavigation(chat(false), messageGroups);
  await fireEvent(screen.getByLabelText('Draft'), 'focus');
  spoken.mockClear();
  await view.rerender(navigationThemed(chat(true), messageGroups));
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('Assistant said. Build ready', { queue: true });
  expect(screen.getByDisplayValue('Thanks')).toBeOnTheScreen();
  expect(focus).not.toHaveBeenCalled();
});

it('S2 opens a history row once through the platform accessibility action', async () => {
  const open = jest.fn();
  await renderNavigation(
    <KiConversationList
      readOnly
      items={[{ id: 'release', title: 'Release notes', updated: Date.now() }]}
      onKiOpenConversation={open}
    />,
    [history, menu],
  );
  await fireEvent(action('Release notes'), 'accessibilityTap');
  expect(open.mock.calls).toEqual([[{ id: 'release' }]]);
});

it('S3 exposes an earlier toolbar through its independent disclosure action', async () => {
  await renderNavigation(
    <KiConversation>
      <KiMessage
        actionsLabel="Earlier reply"
        messageActions={[{ kind: 'regenerate', label: 'Retry first' }]}
      >
        First reply
      </KiMessage>
      <KiMessage
        actionsLabel="Latest reply"
        messageActions={[{ kind: 'regenerate', label: 'Retry second' }]}
      >
        Second reply
      </KiMessage>
    </KiConversation>,
    messageGroups,
  );
  expect(screen.queryByRole('button', { name: 'Retry first' })).toBeNull();
  expect(action('Retry second')).toBeOnTheScreen();
  await fireEvent(action('Show reply actions'), 'accessibilityTap');
  expect(action('Retry first')).toBeOnTheScreen();
});
