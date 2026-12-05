// @native:ki-conversation
// @spec:115-ki-conversation
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMessage } from '@kimen/react-native/ki-message';
import { expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';
import { Platform, TextInput } from 'react-native';
import { messageGroups } from './message-support.js';
import { renderNavigation } from './navigation-support.js';

it.each(['ios', 'android'] as const)(
  'S9 exposes the transcript name and separate messages without a transcript heading on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    await renderNavigation(
      <>
        <KiConversation label="Project chat">
          <KiMessage messageRole="user">Ready?</KiMessage>
          <KiMessage messageRole="event">Searched</KiMessage>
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
    const log = screen.getByTestId('kimen-conversation-viewport');
    expect(log).toHaveProp('role', 'log');
    expect(log).toHaveProp('accessible', false);
    const transcript = within(log);
    for (const [type, name] of [
      ['user', 'You said'],
      ['event', 'System event'],
      ['assistant', 'Ava said'],
    ] as const) {
      const row = transcript.getByTestId(`kimen-message-${type}`);
      expect(row).toHaveProp('role', 'article');
      expect(row).not.toHaveProp('accessible', true);
      const heading =
        platform === 'ios'
          ? within(row).getByRole('heading', { name })
          : within(row).getByLabelText(name);
      expect(heading).toHaveProp('role', 'heading');
    }
    expect(transcript.getByRole('button', { name: 'Retry reply' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Project chat' })).toBeNull();
    if (platform === 'ios') {
      const entry = screen.getByRole('text', { name: 'Project chat' });
      expect(entry).toHaveProp('accessible', true);
      expect(entry).toHaveProp('focusable', false);
      expect(transcript.queryByRole('text', { name: 'Project chat' })).toBeNull();
    } else {
      expect(log).toHaveProp('accessibilityLabel', 'Project chat');
      expect(log).toHaveProp('importantForAccessibility', 'yes');
    }
    expect(transcript.queryByLabelText('Draft')).toBeNull();
    expect(screen.getByLabelText('Draft')).toBeOnTheScreen();
  },
);

it('S9 exposes the transcript name before the ungrouped iOS log', async () => {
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
  expect(list).toHaveProp('role', 'log');
  expect(list.props.accessibilityLabel).toBeUndefined();

  const heading = screen.getByRole('text', { name: 'Project chat' });
  expect(heading).toHaveProp('accessibilityRole', 'text');
  expect(heading).toHaveStyle({ position: 'absolute' });
  const siblings = list.parent?.children;
  expect(siblings?.[siblings.indexOf(list) - 1]).toBe(heading);
  expect(transcript.queryByLabelText('Draft')).toBeNull();
  expect(screen.getByLabelText('Draft')).toBeOnTheScreen();
});

it('S9 exposes the named transcript and author on Android without hardware focus stops', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderNavigation(
    <KiConversation label="Project chat">
      <KiMessage author="Ava said">Ready</KiMessage>
    </KiConversation>,
    messageGroups,
  );
  const list = screen.getByTestId('kimen-conversation-viewport');
  expect(list).toHaveProp('role', 'log');
  expect(list).toHaveProp('accessible', false);
  expect(list).toHaveProp('focusable', false);
  expect(list).not.toHaveProp('screenReaderFocusable', true);
  expect(screen.getByLabelText('Project chat')).toBe(list);
  const author = within(list).getByLabelText('Ava said');
  expect(author).toHaveProp('role', 'heading');
  expect(author).not.toHaveProp('accessible', true);
  expect(author).toHaveProp('screenReaderFocusable', true);
  expect(author).toHaveProp('focusable', false);
  expect(within(list).getByText('Ready')).toBeOnTheScreen();
});
