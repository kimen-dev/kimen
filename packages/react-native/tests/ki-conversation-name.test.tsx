// @native:ki-conversation
// @spec:115-ki-conversation
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMessage } from '@kimen/react-native/ki-message';
import { expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';
import { Platform, TextInput } from 'react-native';
import { messageGroups } from './message-support.js';
import { renderNavigation } from './navigation-support.js';

it('S9 exposes the transcript heading before the ungrouped iOS list', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await renderNavigation(
    <>
      <KiConversation label="Project chat">
        <KiMessage messageRole="user">Ready?</KiMessage>
        <KiMessage
          author="Ava said"
          actionsLabel="Reply actions"
          messageActions={[{ kind: 'regenerate', label: 'Retry reply' }]}
        >
          Ready
        </KiMessage>
      </KiConversation>
      <TextInput accessibilityLabel="Draft" />
    </>,
    messageGroups,
  );
  const list = screen.getByTestId('kimen-conversation-viewport');
  const transcript = within(list);
  expect(transcript.getByRole('heading', { name: 'You said' })).toBeOnTheScreen();
  expect(transcript.getByRole('heading', { name: 'Ava said' })).toBeOnTheScreen();
  expect(transcript.getByRole('button', { name: 'Retry reply' })).toBeOnTheScreen();
  expect(list).not.toHaveProp('accessible', true);
  expect(list).toHaveProp('role', 'list');
  expect(list).not.toHaveProp('accessibilityLabel');

  const heading = screen.getByRole('header', { name: 'Project chat' });
  expect(heading).toHaveProp('accessibilityRole', 'header');
  expect(heading).toHaveStyle({ position: 'absolute' });
  const siblings = list.parent?.children;
  expect(siblings?.[siblings.indexOf(list) - 1]).toBe(heading);
  expect(transcript.queryByLabelText('Draft')).toBeNull();
  expect(screen.getByLabelText('Draft')).toBeOnTheScreen();
});

it('S9 exposes the transcript and author headings on Android without hardware focus stops', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderNavigation(
    <KiConversation label="Project chat">
      <KiMessage author="Ava said">Ready</KiMessage>
    </KiConversation>,
    messageGroups,
  );
  const list = screen.getByTestId('kimen-conversation-viewport');
  expect(list).toHaveProp('role', 'list');
  expect(list).toHaveProp('accessible', false);
  expect(list).toHaveProp('focusable', false);
  expect(list).not.toHaveProp('screenReaderFocusable', true);
  const heading = screen.getByLabelText('Project chat');
  expect(heading).toHaveProp('accessibilityRole', 'header');
  const author = within(list).getByLabelText('Ava said');
  expect(author).toHaveProp('role', 'heading');
  for (const element of [heading, author]) {
    expect(element).not.toHaveProp('accessible', true);
    expect(element).toHaveProp('screenReaderFocusable', true);
    expect(element).toHaveProp('focusable', false);
  }
  expect(within(list).getByText('Ready')).toBeOnTheScreen();
});
