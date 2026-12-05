// @spec:308-react-native-ai-conversation
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiConversationList } from '@kimen/react-native/ki-conversation-list';
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { KiMessage } from '@kimen/react-native/ki-message';
import { tokens as history } from '@kimen/react-native/theme/onmars/ki-conversation-list';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { memo } from 'react';
import { AccessibilityInfo, TextInput, View } from 'react-native';
import { markdownGroups, messageGroups } from './message-support.js';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { action } from './overlay-support.js';
import { announce } from './support.js';

const MemoMessage = memo(KiMessage);

it('S6 speaks the complete host-supplied announcement for a composed reply once', async () => {
  const spoken = announce();
  const chat = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming} announcement="Revenue rose by 12%">
        <View />
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(chat(true), messageGroups);
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(chat(false), messageGroups));
  expect(spoken.mock.calls).toEqual([['Revenue rose by 12%', { queue: true }]]);
});

it('S5 declares default task speech labels in the generated resolver', async () => {
  const { resolveKiMarkdownProps } = await import('../src/generated/ki-markdown.js');
  expect(resolveKiMarkdownProps({})).toMatchObject({
    taskCheckedLabel: 'Checked',
    taskUncheckedLabel: 'Unchecked',
  });
});

it('S5 announces the localized checked and unchecked task labels together on completion', async () => {
  const spoken = announce();
  const chat = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming}>
        <KiMarkdown
          srcText={'- [x] Ship\n- [ ] Review'}
          taskCheckedLabel="Terminée"
          taskUncheckedLabel="À faire"
        />
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(chat(true), markdownGroups);
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(chat(false), markdownGroups));
  expect(screen.getByRole('checkbox', { name: 'Ship', checked: true })).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Review', checked: false })).toBeOnTheScreen();
  expect(spoken.mock.calls).toEqual([
    ['Assistant said. Terminée. Ship À faire. Review', { queue: true }],
  ]);
});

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

it('S1 announces an arriving and completing memoized reply outside the render window', async () => {
  const spoken = announce();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const chat = (streaming?: boolean, arrived = false) => (
    <KiConversation stickToBottom>
      {Array.from({ length: 60 }, (_, i) => (
        <KiMessage key={i}>{`Existing ${String(i)}`}</KiMessage>
      ))}
      {streaming !== undefined && (
        <MemoMessage key="new" streaming={streaming}>
          Reply beyond the window
        </MemoMessage>
      )}
      {arrived && <MemoMessage key="complete">Completed reply arriving offscreen</MemoMessage>}
    </KiConversation>
  );
  const view = await renderNavigation(chat(), messageGroups);
  spoken.mockClear();
  await view.rerender(navigationThemed(chat(true), messageGroups));
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(chat(false), messageGroups));
  expect(screen.queryByText('Reply beyond the window')).toBeNull();
  await view.rerender(navigationThemed(chat(false, true), messageGroups));
  expect(screen.queryByText('Completed reply arriving offscreen')).toBeNull();
  expect(spoken.mock.calls).toEqual([
    ['Assistant said. Reply beyond the window', { queue: true }],
    ['Assistant said. Completed reply arriving offscreen', { queue: true }],
  ]);
  expect(focus).not.toHaveBeenCalled();
});

it('S1 opens existing history silently and announces a keyed insertion once', async () => {
  const spoken = announce();
  const chat = (order: readonly string[]) => (
    <KiConversation>
      {order.map((id) => (
        <KiMessage key={id}>{id}</KiMessage>
      ))}
    </KiConversation>
  );
  const view = await renderNavigation(chat(['Original', 'Previous']), messageGroups);
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(chat(['Previous', 'New', 'Original']), messageGroups));
  await view.rerender(navigationThemed(chat(['New', 'Original', 'Previous']), messageGroups));
  expect(spoken.mock.calls).toEqual([['Assistant said. New', { queue: true }]]);
});

it('S1 announces a keyed reply rendered through memo', async () => {
  const spoken = announce();
  const chat = (arrived: boolean) => (
    <KiConversation>
      <KiMessage key="old">History</KiMessage>
      {arrived && <MemoMessage key="new">Memoized arrival</MemoMessage>}
    </KiConversation>
  );
  const view = await renderNavigation(chat(false), messageGroups);
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(chat(true), messageGroups));
  expect(screen.getByText('Memoized arrival')).toBeOnTheScreen();
  expect(spoken.mock.calls).toEqual([['Assistant said. Memoized arrival', { queue: true }]]);
});
