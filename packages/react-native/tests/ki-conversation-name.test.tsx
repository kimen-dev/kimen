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
      expect(within(row).getByRole('heading', { name })).toBeOnTheScreen();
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
