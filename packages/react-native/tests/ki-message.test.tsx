// @native:ki-message
// @native:ki-conversation
// @spec:115-ki-conversation
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { KiMessage } from '@kimen/react-native/ki-message';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, I18nManager, Text, View } from 'react-native';
import { markdownGroups, messageGroups } from './message-support.js';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { announce, state, styles } from './support.js';
import { backgroundImage, gradient } from './surface-gradient.fixture.js';

jest.unmock('react-native/Libraries/Components/View/View');

it('S1 S2 S9 S11 S12 S14 renders role-specific content, author and custom actions in RTL', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderNavigation(
    <KiConversation label="Project chat">
      <KiMessage messageRole="user">Build status?</KiMessage>
      <KiMessage messageRole="event" iconName="search">
        Searched
      </KiMessage>
      <KiMessage author="Ava said" avatar={<Text>Avatar</Text>} actions={<Text>Copy</Text>}>
        <Text>Ready</Text>
      </KiMessage>
    </KiConversation>,
    messageGroups,
    { tokens: { 'ki-message-user-bg': '#143642' } },
  );
  expect(screen.getByLabelText('Project chat')).toBeOnTheScreen();
  expect(screen.getByLabelText('You said')).toBeOnTheScreen();
  expect(screen.getByLabelText('System event')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ava said')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ava said')).toHaveStyle({ bottom: 0 });
  expect(screen.getByTestId('kimen-message-user')).toHaveStyle({
    direction: 'rtl',
    alignSelf: 'flex-end',
    backgroundColor: '#143642',
  });
  expect(screen.getByTestId('kimen-message-event')).toHaveStyle({ alignSelf: 'stretch' });
  const eventText = screen.getByText('Searched').parent;
  if (!eventText) throw new Error('Expected event content');
  expect(styles(eventText).flexWrap).toBe('nowrap');
  expect(screen.getByText('Avatar')).toBeOnTheScreen();
  expect(screen.getByText('Ready')).toBeOnTheScreen();
  expect(screen.getByText('Copy')).toBeOnTheScreen();
});

it('S1 keeps the role-specific typography for message bodies', async () => {
  await renderNavigation(
    <KiConversation>
      <KiMessage messageRole="user">Build status?</KiMessage>
      <KiMessage messageRole="event">Searched</KiMessage>
    </KiConversation>,
    messageGroups,
    { tokens: { 'ki-typography-size-body-2': 17, 'ki-typography-size-caption-2': 11 } },
  );
  expect(screen.getByText('Build status?')).toHaveStyle({ fontSize: 17 });
  expect(screen.getByText('Searched')).toHaveStyle({ fontSize: 11, textAlign: 'center' });
});

it.each([
  ['S21', 0, 'start', 'flex-start', 'auto'],
  ['S22', 1, 'end', 'flex-end', 'right'],
] as const)(
  '%s places the event row and aligns its text from the event alignment tokens',
  async (_id, align, edge, alignSelf, textAlign) => {
    await renderNavigation(
      <KiConversation>
        <KiMessage messageRole="event">Seed updated</KiMessage>
      </KiConversation>,
      messageGroups,
      { tokens: { 'ki-message-event-align': align, 'ki-message-event-text-align': edge } },
    );
    expect(screen.getByTestId('kimen-message-event')).toHaveStyle({ alignSelf });
    expect(screen.getByText('Seed updated')).toHaveStyle({ textAlign });
  },
);

it('S10 S13 streams a static caret and queues one full reply on completion', async () => {
  const spoken = announce();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const transcript = (streaming: boolean, text: string) => (
    <View>
      <KiConversation>
        <KiMessage streaming={streaming}>{text}</KiMessage>
      </KiConversation>
    </View>
  );
  const view = await renderNavigation(transcript(true, 'Build'), messageGroups);
  expect(state(screen.getByLabelText('Assistant said')).busy).toBe(true);
  expect(
    screen.getByTestId('kimen-message-caret', { includeHiddenElements: true }),
  ).toBeOnTheScreen();
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(transcript(false, 'Build ready'), messageGroups));
  expect(screen.queryByTestId('kimen-message-caret', { includeHiddenElements: true })).toBeNull();
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('Assistant said. Build ready', { queue: true });
  expect(focus).not.toHaveBeenCalled();
});

it.each(['user', 'event', 'assistant'] as const)(
  'S20 preserves ordinary Markdown punctuation as literal %s text',
  async (role) => {
    const source = 'Show **exactly** as typed';
    await renderNavigation(<KiMessage messageRole={role}>{source}</KiMessage>, messageGroups);
    expect(screen.getByText(source)).toBeOnTheScreen();
  },
);

it('S20 renders an explicit Markdown child with its own link policy', async () => {
  const onNavigate = jest.fn();
  const source = '# Release ready\n\n[Read the guide](/guide)\n\n[Blocked](javascript&colon;alert)';
  await renderNavigation(
    <KiMessage>
      <KiMarkdown>{source}</KiMarkdown>
    </KiMessage>,
    markdownGroups,
    { onNavigate },
  );
  expect(screen.getByRole('header', { name: 'Release ready' })).toBeOnTheScreen();
  expect(screen.getByText('Blocked')).toBeOnTheScreen();
  expect(screen.queryByRole('link', { name: 'Blocked' })).toBeNull();
  await fireEvent.press(screen.getByRole('link', { name: 'Read the guide' }));
  expect(onNavigate.mock.calls).toEqual([['/guide']]);
});

it('S10 announces the readable explicit Markdown once when a reply completes', async () => {
  const spoken = announce();
  const reply = (streaming: boolean, source: string) => (
    <KiConversation>
      <KiMessage streaming={streaming}>
        <KiMarkdown streaming={streaming} srcText={source} />
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(reply(true, '## Status'), markdownGroups);
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(
    navigationThemed(reply(false, '## Status\n\n[Read the guide](/guide)'), markdownGroups),
  );
  expect(spoken.mock.calls).toEqual([['Assistant said. Status Read the guide', { queue: true }]]);
});

it('S10 uses the Markdown child streaming mode when a reply completes', async () => {
  const spoken = announce();
  const reply = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming}>
        <KiMarkdown streaming srcText={'Name | State\n--- | ---'} />
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(reply(true), markdownGroups);
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(reply(false), markdownGroups));
  expect(screen.getByText('Name | State')).toBeOnTheScreen();
  expect(spoken.mock.calls).toEqual([['Assistant said. Name | State', { queue: true }]]);
});

it.each([
  { mark: 'x', checked: true, description: 'Checked' },
  { mark: ' ', checked: false, description: 'Unchecked' },
])(
  'S10 announces the rendered task state as $description once',
  async ({ mark, checked, description }) => {
    const spoken = announce();
    const reply = (streaming: boolean) => (
      <KiConversation>
        <KiMessage streaming={streaming}>
          <KiMarkdown srcText={`- [${mark}] Ship\n- Review`} />
        </KiMessage>
      </KiConversation>
    );
    const view = await renderNavigation(reply(true), markdownGroups);
    expect(
      screen.getByRole('checkbox', { name: 'Ship', checked, disabled: true }),
    ).toBeOnTheScreen();
    expect(spoken).not.toHaveBeenCalled();
    await view.rerender(navigationThemed(reply(false), markdownGroups));
    expect(
      screen.getByRole('checkbox', { name: 'Ship', checked, disabled: true }),
    ).toBeOnTheScreen();
    expect(spoken.mock.calls).toEqual([
      [`Assistant said. ${description}. Ship Review`, { queue: true }],
    ]);
  },
);

it('S10 announces content when aria-hidden overrides the legacy visibility prop', async () => {
  const spoken = announce();
  const reply = (streaming: boolean) => (
    <KiConversation>
      <KiMessage streaming={streaming}>
        <Text accessibilityElementsHidden aria-hidden={false}>
          Build ready
        </Text>
        <View accessibilityElementsHidden aria-hidden={false} style={{ display: 'none' }}>
          <KiMarkdown srcText="Hidden draft" />
        </View>
        <View aria-hidden={false} importantForAccessibility="no-hide-descendants">
          <KiMarkdown srcText="Private checklist" />
        </View>
      </KiMessage>
    </KiConversation>
  );
  const view = await renderNavigation(reply(true), markdownGroups);
  expect(screen.getByText('Build ready', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(reply(false), markdownGroups));
  expect(spoken.mock.calls).toEqual([['Assistant said. Build ready', { queue: true }]]);
});

it.each([undefined, 'Release confirmed'])(
  'S10 omits hidden Markdown on completion with override %s',
  async (override) => {
    const spoken = announce();
    const reply = (streaming: boolean) => (
      <KiConversation>
        <KiMessage
          streaming={streaming}
          {...(override === undefined ? {} : { announcementText: override })}
        >
          <KiMarkdown srcText="Build ready" />
          <View style={[{ padding: 8 }, { display: 'none' }]}>
            <KiMarkdown srcText="Hidden draft" />
          </View>
          <View aria-hidden>
            <KiMarkdown srcText="Internal checklist" />
          </View>
          <View importantForAccessibility="no-hide-descendants">
            <KiMarkdown srcText="Private note" />
          </View>
        </KiMessage>
      </KiConversation>
    );
    const view = await renderNavigation(reply(true), markdownGroups);
    expect(spoken).not.toHaveBeenCalled();
    await view.rerender(navigationThemed(reply(false), markdownGroups));
    expect(spoken.mock.calls).toEqual([
      [`Assistant said. ${override ?? 'Build ready'}`, { queue: true }],
    ]);
  },
);

it('S11 paints the configured gradient over the user bubble only', async () => {
  await renderNavigation(
    <>
      <KiMessage messageRole="user">Build status?</KiMessage>
      <KiMessage>Ready</KiMessage>
    </>,
    messageGroups,
    { tokens: { 'ki-message-user-bg': '#223344', 'ki-message-user-bg-image': gradient } },
  );
  expect(screen.getByTestId('kimen-message-user')).toHaveStyle({
    backgroundColor: '#223344',
    experimental_backgroundImage: backgroundImage,
  });
  expect(screen.getByTestId('kimen-message-assistant')).not.toHaveStyle({
    experimental_backgroundImage: backgroundImage,
  });
});
