// @native:ki-conversation
// @spec:115-ki-conversation
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMessage } from '@kimen/react-native/ki-message';
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { TextInput } from 'react-native';
import { messageGroups } from './message-support.js';
import { renderNavigation } from './navigation-support.js';

it('S9 exposes a named list and independent message and composer labels', async () => {
  await renderNavigation(
    <>
      <KiConversation label="Project chat">
        <KiMessage messageRole="user">Ready?</KiMessage>
        <KiMessage author="Ava said">Ready</KiMessage>
      </KiConversation>
      <TextInput accessibilityLabel="Draft" />
    </>,
    messageGroups,
  );
  const list = screen.getByRole('list', { name: 'Project chat' });
  expect(list).toBeOnTheScreen();
  expect(list).toHaveStyle({ bottom: 0 });
  expect(screen.getByLabelText('You said')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ava said')).toBeOnTheScreen();
  expect(screen.getByLabelText('Draft')).toBeOnTheScreen();
});
