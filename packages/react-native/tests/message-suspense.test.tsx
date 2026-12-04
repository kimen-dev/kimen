// @native:ki-message
// @native:ki-conversation
// @spec:115-ki-conversation
import { expect, it, jest } from '@jest/globals';
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { KiMessage } from '@kimen/react-native/ki-message';
import { act, screen } from '@testing-library/react-native';
import { Suspense, use } from 'react';
import { Text, View } from 'react-native';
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

it.each([false, true])(
  'S10 announces the complete rendered reply once with a pending branch of %s',
  async (pending) => {
    const spoken = announce();
    let resolve!: (value: string) => void;
    const promise = new Promise<string>((done) => {
      resolve = done;
    });
    if (!pending) {
      resolve('**Build ready**\n\n- [x] Ship');
      await promise;
    }

    function ResolvedMarkdown() {
      return <KiMarkdown srcText={use(promise)} />;
    }

    const reply = (streaming: boolean) => (
      <KiConversation>
        <KiMessage streaming={streaming}>
          <Text>Summary</Text>
          <Suspense fallback={<Text>Loading draft</Text>}>
            <ResolvedMarkdown />
            <View accessibilityElementsHidden>
              <KiMarkdown srcText="Internal checklist" />
            </View>
          </Suspense>
          <Text>Review next</Text>
        </KiMessage>
      </KiConversation>
    );
    const view = await renderNavigation(reply(true), markdownGroups);
    expect(screen.getByText(pending ? 'Loading draft' : 'Build ready')).toBeOnTheScreen();
    expect(spoken).not.toHaveBeenCalled();
    await view.rerender(navigationThemed(reply(false), markdownGroups));
    if (pending) {
      expect(spoken).not.toHaveBeenCalled();
      await act(async () => {
        resolve('**Build ready**\n\n- [x] Ship');
        await promise;
      });
    }
    expect(screen.queryByText('Loading draft')).toBeNull();
    expect(screen.getByText('Build ready')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Ship', checked: true })).toBeOnTheScreen();
    expect(spoken.mock.calls).toEqual([
      ['Assistant said. Summary Build ready Checked. Ship Review next', { queue: true }],
    ]);
  },
);
