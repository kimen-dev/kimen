// @native:ki-message
// @spec:131-message-actions
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMessage } from '@kimen/react-native/ki-message';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { memo } from 'react';
import { Pressable, Text } from 'react-native';
import { messageGroups } from './message-support.js';
import { renderNavigation } from './navigation-support.js';
import { action } from './overlay-support.js';

it('S1 S7 S8 finds the latest reply through fragments and keeps platform traversal in authored order', async () => {
  const change = jest.fn();
  await renderNavigation(
    <KiConversation>
      <>
        <KiMessage
          key="older"
          actionsLabel="Earlier"
          branchCount={3}
          branchIndex={2}
          onKiBranchChange={change}
          messageActions={[{ kind: 'regenerate', label: 'Retry older' }]}
        >
          Older
        </KiMessage>
      </>
      <>
        <KiMessage
          key="newer"
          actionsLabel="Latest"
          messageActions={[{ kind: 'regenerate', label: 'Retry newer' }]}
        >
          Newer
        </KiMessage>
        <KiMessage key="user" messageRole="user">
          Thanks
        </KiMessage>
      </>
    </KiConversation>,
    messageGroups,
  );
  expect(action('Retry newer')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Retry older' })).toBeNull();
  await fireEvent(action('Show reply actions'), 'accessibilityTap');
  const controls = screen.getAllByRole('button');
  expect(controls).toEqual([
    action('Retry older'),
    action('Previous response'),
    action('Next response'),
    action('Retry newer'),
  ]);
  await fireEvent(action('Previous response'), 'focus');
  expect(change).not.toHaveBeenCalled();
  await fireEvent(action('Previous response'), 'accessibilityTap');
  expect(change.mock.calls).toEqual([[{ index: 1 }]]);
});

it('S6 preserves an earlier authored action when only branches use a disclosure', async () => {
  const copy = jest.fn();
  await renderNavigation(
    <KiConversation>
      <KiMessage
        key="early"
        branchCount={2}
        actions={
          <Pressable accessibilityRole="button" onPress={copy}>
            <Text>Copy older</Text>
          </Pressable>
        }
      >
        Older
      </KiMessage>
      <KiMessage key="late">Newer</KiMessage>
    </KiConversation>,
    messageGroups,
  );
  await fireEvent.press(action('Copy older'));
  expect(copy).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: 'Next response' })).toBeNull();
});

it('S1 hides the earlier toolbar when the latest reply is memoized', async () => {
  const MemoMessage = memo(KiMessage);
  await renderNavigation(
    <KiConversation>
      <KiMessage
        key="older"
        actionsLabel="Earlier"
        messageActions={[{ kind: 'regenerate', label: 'Retry older' }]}
      >
        Older
      </KiMessage>
      <MemoMessage
        key="latest"
        actionsLabel="Latest"
        messageActions={[{ kind: 'regenerate', label: 'Retry latest' }]}
      >
        Latest
      </MemoMessage>
    </KiConversation>,
    messageGroups,
  );
  expect(action('Retry latest')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Retry older' })).toBeNull();
});
