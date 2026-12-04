// @native:ki-message
// @native:ki-conversation
// @spec:115-ki-conversation
import { expect, it, jest } from '@jest/globals';
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { KiMessage } from '@kimen/react-native/ki-message';
import { act, screen } from '@testing-library/react-native';
import { Suspense, use } from 'react';
import { Text } from 'react-native';
import { markdownGroups } from './message-support.js';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { announce } from './support.js';
import type * as MockNativeHost from './timeline-host-mock.js';

jest.mock('react-native/Libraries/Components/View/View', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof MockNativeHost>('./timeline-host-mock.js')
    .mockFabricHost('View'),
}));

jest.mock('react-native/Libraries/Text/Text', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof MockNativeHost>('./timeline-host-mock.js')
    .mockFabricHost('Text'),
}));

it('S10 announces the supplied source once while a custom Suspense fallback is visible', async () => {
  const spoken = announce();
  let resolve!: (value: string) => void;
  const promise = new Promise<string>((done) => {
    resolve = done;
  });

  function ResolvedMarkdown() {
    return <KiMarkdown srcText={use(promise)} />;
  }

  function CustomReply() {
    return (
      <Suspense fallback={<Text>Loading draft</Text>}>
        <ResolvedMarkdown />
      </Suspense>
    );
  }

  const reply = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming} announcement="Build ready">
        <CustomReply />
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(reply(true), markdownGroups);
  expect(screen.getByText('Loading draft')).toBeOnTheScreen();
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(reply(false), markdownGroups));
  await act(async () => {
    resolve('**Build ready**');
    await promise;
  });
  expect(screen.getByText('Build ready')).toBeOnTheScreen();
  expect(spoken.mock.calls).toEqual([['Build ready', { queue: true }]]);
});
