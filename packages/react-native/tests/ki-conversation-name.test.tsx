// @native:ki-conversation
// @spec:115-ki-conversation
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMessage } from '@kimen/react-native/ki-message';
import { expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';
import { Platform, TextInput } from 'react-native';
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
  const transcript = within(list);
  expect(transcript.getByText('Ava said')).toBeOnTheScreen();
  expect(transcript.getByRole('heading', { name: 'You said' })).toBeOnTheScreen();
  expect(transcript.getByRole('heading', { name: 'Ava said' })).toBeOnTheScreen();
  expect(transcript.queryByLabelText('Draft')).toBeNull();
  expect(screen.getByLabelText('Draft')).toBeOnTheScreen();
});

it('S9 keeps the Android list and the author available to the reader without hardware focus stops', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderNavigation(
    <KiConversation label="Project chat">
      <KiMessage author="Ava said">Ready</KiMessage>
    </KiConversation>,
    messageGroups,
  );
  const list = screen.getByTestId('kimen-conversation-viewport');
  expect(list).toHaveProp('role', 'list');
  expect(list).toHaveProp('accessibilityLabel', 'Project chat');
  const author = within(list).getByText('Ava said');
  expect(author).toHaveProp('role', 'heading');
  for (const element of [list, author]) {
    expect(element).not.toHaveProp('accessible', true);
    expect(element).toHaveProp('screenReaderFocusable', true);
    expect(element).toHaveProp('focusable', false);
  }
  expect(within(list).getByText('Ready')).toBeOnTheScreen();
});
