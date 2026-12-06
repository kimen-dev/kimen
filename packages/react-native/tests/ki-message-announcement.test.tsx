// @native:ki-message
// @spec:115-ki-conversation
import { Fragment } from 'react';
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMessage } from '@kimen/react-native/ki-message';
import { expect, it, jest } from '@jest/globals';
import { AccessibilityInfo, Text } from 'react-native';
import { messageGroups } from './message-support.js';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { screen } from '@testing-library/react-native';
import { announce, styles } from './support.js';

function Result() {
  return <Text>Custom chart</Text>;
}

it('S10 announces both rendered parts of a reusable literal iterable once', async () => {
  const spoken = announce();
  const parts = new Set(['Build ready.', 'Next step.']);
  const chat = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming}>{parts}</KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(chat(true), messageGroups);
  expect(screen.getByText('Build ready.')).toBeOnTheScreen();
  expect(screen.getByText('Next step.')).toBeOnTheScreen();
  await view.rerender(navigationThemed(chat(false), messageGroups));
  expect(spoken.mock.calls).toEqual([['Assistant said. Build ready. Next step.', { queue: true }]]);
});

it('S10 announces the plain body in authored Text when the stream completes', async () => {
  const spoken = announce();
  const chat = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming}>
        <Text>Formatted reply ready</Text>
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(chat(true), messageGroups);
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(chat(false), messageGroups));
  expect(spoken.mock.calls).toEqual([['Assistant said. Formatted reply ready', { queue: true }]]);
});

it('S10 announces the authored text for a reply with opaque content', async () => {
  const spoken = announce();
  const chat = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming} announcementText="Revenue rose by 12%">
        <Result />
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(chat(true), messageGroups);
  await view.rerender(navigationThemed(chat(false), messageGroups));
  expect(spoken.mock.calls).toEqual([['Assistant said. Revenue rose by 12%', { queue: true }]]);
});

it('S14 paints a bubble outline and keeps the streaming caret visible in increased contrast', async () => {
  jest.spyOn(AccessibilityInfo, 'isDarkerSystemColorsEnabled').mockResolvedValue(true);
  await renderNavigation(
    <KiConversation>
      <KiMessage messageRole="user">Build status?</KiMessage>
      <KiMessage streaming>Build</KiMessage>
    </KiConversation>,
    messageGroups,
  );
  expect(screen.getByTestId('kimen-message-user')).toHaveStyle({ borderWidth: 1 });
  const caret = screen.getByTestId('kimen-message-caret', { includeHiddenElements: true });
  const paint = styles(caret);
  expect(paint.width).toBeGreaterThan(0);
  expect(paint.height).toBeGreaterThan(0);
  expect(paint.backgroundColor).toBe('#181613');
});

it('S10 preserves inline native Text runs within a completed message', async () => {
  const spoken = announce();
  const chat = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming}>
        <Text>
          Build: on<Text>mars</Text>.
        </Text>
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(chat(true), messageGroups);
  await view.rerender(navigationThemed(chat(false), messageGroups));
  expect(spoken.mock.calls).toEqual([['Assistant said. Build: onmars.', { queue: true }]]);
});

it('S10 joins separate blocks while preserving whitespace within native Text', async () => {
  const spoken = announce();
  const chat = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming}>
        <Fragment>
          <Text>
            Build: on<Text>{'mars '}</Text>
            {' today.'}
          </Text>
        </Fragment>
        <Fragment>
          <Text>{'  Next step.'}</Text>
        </Fragment>
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(chat(true), messageGroups);
  await view.rerender(navigationThemed(chat(false), messageGroups));
  expect(spoken.mock.calls).toEqual([
    ['Assistant said. Build: onmars  today. Next step.', { queue: true }],
  ]);
});
