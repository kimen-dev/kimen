// @native:ki-conversation-list
// @spec:209-ki-conversation-list
import { KiConversationList } from '@kimen/react-native/ki-conversation-list';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as history } from '@kimen/react-native/theme/onmars/ki-conversation-list';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-menu-item';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking, Platform } from 'react-native';
import { state, styles } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';
import { formContrast } from '../src/form-contrast.js';
import {
  action,
  layout,
  measureFrames,
  modal,
  modalContainer,
  mockScreenReaderTarget,
} from './overlay-support.js';
import { navigationThemed, renderNavigation } from './navigation-support.js';

const items = [
  { id: 'release', title: 'Release notes', updated: Date.now() },
  { id: 'chart', title: 'Chart review', updated: Date.now(), pinned: true },
] as const;
const groups = [history, menu, item, input];
const noMotion = {
  theme: (settings: Parameters<typeof selectNativeTheme>[0]) =>
    selectNativeTheme({ ...settings, reducedMotion: true }),
};
const choose = async (label: string) => {
  await fireEvent.press(action('Options for Release notes'));
  await fireEvent.press(screen.getByRole('menuitem', { name: label }));
};

it('S1 S2 S3 S4 groups, names, filters and opens the current place', async () => {
  const open = jest.fn();
  await renderNavigation(
    <KiConversationList items={items} searchable current="release" onKiOpenConversation={open} />,
    groups,
  );
  expect(screen.getByText('Pinned')).toBeOnTheScreen();
  expect(screen.getByText('Today')).toBeOnTheScreen();
  expect(state(action('Release notes, current page')).selected).toBe(true);
  expect(action('Release notes, current page')).toHaveStyle({
    backgroundColor: '#ffebe5',
    borderRadius: 8,
  });
  expect(screen.getByTestId('kimen-conversation-history').props.role).toBe('navigation');
  expect(action('Options for Release notes')).toBeOnTheScreen();
  await fireEvent(action('Release notes, current page'), 'accessibilityTap');
  expect(open).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledWith({ id: 'release' });
  await fireEvent.changeText(screen.getByLabelText('Search chats'), 'chart');
  expect(action('Chart review')).toBeOnTheScreen();
  expect(screen.queryByText('Release notes')).toBeNull();
});

it('S5 commits an inline rename and reports the pin request against the same id', async () => {
  const rename = jest.fn();
  const pin = jest.fn();
  await renderNavigation(
    <KiConversationList items={items} onKiRename={rename} onKiPin={pin} />,
    groups,
  );
  await choose('Rename');
  const field = screen.getByLabelText('Chat name');
  await fireEvent.changeText(field, '  Release draft  ');
  await fireEvent(field, 'submitEditing');
  expect(rename).toHaveBeenCalledTimes(1);
  expect(rename).toHaveBeenCalledWith({ id: 'release', title: 'Release draft' });
  expect(action('Release notes')).toBeOnTheScreen();
  await choose('Pin');
  expect(pin).toHaveBeenCalledWith({ id: 'release', pinned: true });
});

it('S6 S7 cancels or confirms the row deletion and applies the surface override', async () => {
  const remove = jest.fn();
  await renderNavigation(<KiConversationList items={items} onKiDelete={remove} />, groups, {
    tokens: { 'ki-conversation-list-bg': '#143642' },
  });
  expect(screen.getByTestId('kimen-conversation-history')).toHaveStyle({
    backgroundColor: '#143642',
  });
  await choose('Delete');
  expect(screen.getByText('Delete this conversation?')).toBeOnTheScreen();
  await fireEvent(modal(), 'requestClose');
  expect(remove).not.toHaveBeenCalled();
  await choose('Delete');
  await fireEvent(action('Delete'), 'accessibilityTap');
  expect(remove).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledWith({ id: 'release' });
});

it('S5 S6 focuses the first row command and returns to the opener on iOS Accessibility Escape', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  measureFrames().mockImplementation((callback) => {
    callback(10, 10, 44, 44);
  });
  const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
  jest.spyOn(native, 'findNodeHandle', 'get').mockReturnValue((target: unknown) => {
    const label = (target as { props?: { accessibilityLabel?: string } } | undefined)?.props
      ?.accessibilityLabel;
    return label === 'Rename' ? 485 : label === 'Options for Release notes' ? 486 : null;
  });
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  await renderNavigation(<KiConversationList items={items} />, groups, noMotion);
  await fireEvent.press(action('Options for Release notes'));
  await fireEvent(modal(), 'show');
  expect(focus).not.toHaveBeenCalled();
  await fireEvent(screen.getByTestId('kimen-composite-sheet'), 'layout', layout(110, 75));
  expect(focus).toHaveBeenLastCalledWith(485);

  const dismiss = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBeNull();
  await act(dismiss);
  expect(focus).toHaveBeenLastCalledWith(486);
});

it('S6 closes history options through Android Back and restores focus to the opener', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const opener = mockScreenReaderTarget('Options for Release notes');
  try {
    await renderNavigation(<KiConversationList items={items} />, groups, noMotion);
    await fireEvent(action('Options for Release notes'), 'accessibilityTap');
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeOnTheScreen();
    await fireEvent(modal(), 'requestClose');
    await act(() => jest.advanceTimersByTimeAsync(17));
    expect(opener.focus).toHaveBeenLastCalledWith(opener.nativeTag);
  } finally {
    opener.restore();
  }
});

it('S6 restores screen-reader focus to a surviving row after confirmed deletion', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const surviving = mockScreenReaderTarget('Chart review');
  try {
    const remove = jest.fn();
    const view = await renderNavigation(
      <KiConversationList items={items} onKiDelete={remove} />,
      groups,
      noMotion,
    );
    await choose('Delete');
    const dismiss = modal().props.onDismiss as () => void;
    await fireEvent(action('Delete'), 'accessibilityTap');
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith({ id: 'release' });
    await view.rerender(
      navigationThemed(<KiConversationList items={items.slice(1)} />, groups, noMotion),
    );
    await act(dismiss);
    expect(surviving.focus).toHaveBeenLastCalledWith(surviving.nativeTag);
    expect(action('Chart review')).toBeOnTheScreen();
  } finally {
    surviving.restore();
  }
});

it('S4 paints the shared focus ring on conversation search', async () => {
  await renderNavigation(<KiConversationList items={items} searchable />, groups, {
    tokens: { 'ki-input-focus-ring-color': '#226699' },
  });
  const search = screen.getByLabelText('Search chats');
  await fireEvent(search, 'focus');
  expect(search.parent).toHaveStyle({ outlineColor: '#226699', outlineWidth: 2 });
  await fireEvent(search, 'blur');
  expect(search.parent).not.toHaveStyle({ outlineWidth: 2 });
});

it('S5 paints and clears the shared outline on the rename editor opened from the row menu', async () => {
  await renderNavigation(<KiConversationList items={items} />, groups, {
    tokens: { 'ki-focus-ring-color': '#226699' },
  });
  await choose('Rename');
  const editor = screen.getByLabelText('Chat name');
  await fireEvent(editor, 'focus');
  expect(editor).toHaveStyle({ outlineColor: '#226699', outlineWidth: 2 });
  await fireEvent(editor, 'blur');
  expect(editor).not.toHaveStyle({ outlineWidth: 2 });
});

it('S8 marks the current native link and routes it independently of button requests', async () => {
  const route = jest.fn();
  const open = jest.fn();
  await renderNavigation(
    <KiConversationList
      items={[{ ...items[0], href: '/chats/release' }, items[1]]}
      current="release"
      readOnly
      onKiOpenConversation={open}
    />,
    groups,
    { onNavigate: route },
  );
  const link = screen.getByRole('link', { name: 'Release notes, current page' });
  expect(state(link).selected).toBe(true);
  await fireEvent(link, 'accessibilityTap');
  expect(route.mock.calls).toEqual([['/chats/release']]);
  expect(open).not.toHaveBeenCalled();
  await fireEvent.press(action('Chart review'));
  expect(open.mock.calls).toEqual([[{ id: 'chart' }]]);
});

it('S8 keeps a relative destination on the open button without a provider router', async () => {
  const open = jest.fn();
  await renderNavigation(
    <KiConversationList
      items={[{ ...items[0], href: '/chats/release' }]}
      onKiOpenConversation={open}
    />,
    groups,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Release notes' }));
  expect(open.mock.calls).toEqual([[{ id: 'release' }]]);
});

it('S8 routes a relative path with a colon after a space', async () => {
  const route = jest.fn();
  const open = jest.fn();
  await renderNavigation(
    <KiConversationList
      items={[{ ...items[0], href: 'Release notes: v2' }]}
      onKiOpenConversation={open}
    />,
    groups,
    { onNavigate: route },
  );
  await fireEvent.press(screen.getByRole('link', { name: 'Release notes' }));
  expect(route.mock.calls).toEqual([['Release%20notes:%20v2']]);
  expect(open).not.toHaveBeenCalled();
});

async function withNativeURL(run: () => Promise<void>): Promise<void> {
  const { URL: NativeURL } = jest.requireActual<{ URL: typeof URL }>(
    'react-native/Libraries/Blob/URL',
  );
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'URL');
  Object.defineProperty(globalThis, 'URL', { configurable: true, value: NativeURL });
  try {
    await run();
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'URL', descriptor);
  }
}

it('S8 opens a normalized absolute destination through Linking', async () => {
  await withNativeURL(async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const route = jest.fn();
    const openConversation = jest.fn();
    await renderNavigation(
      <KiConversationList
        items={[{ ...items[0], href: 'HTTPS://example.org:8443/Draft notes' }]}
        onKiOpenConversation={openConversation}
      />,
      groups,
      { onNavigate: route },
    );
    await fireEvent.press(screen.getByRole('link', { name: 'Release notes' }));
    expect(open).toHaveBeenCalledWith('https://example.org:8443/Draft%20notes');
    expect(route).not.toHaveBeenCalled();
    expect(openConversation).not.toHaveBeenCalled();
  });
});

it('S8 opens an absolute destination with an unmatched path surrogate', async () => {
  await withNativeURL(async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    open.mockClear();
    const openConversation = jest.fn();
    await renderNavigation(
      <KiConversationList
        items={[{ ...items[0], href: 'https://example.org/notes-\ud800' }]}
        onKiOpenConversation={openConversation}
      />,
      groups,
    );
    await fireEvent.press(screen.getByRole('link', { name: 'Release notes' }));
    expect(open.mock.calls).toEqual([['https://example.org/notes-%EF%BF%BD']]);
    expect(openConversation).not.toHaveBeenCalled();
  });
});

it('S8 opens a destination with unmatched surrogates in the username and password', async () => {
  const href = `https://name${String.fromCharCode(0xd800)}:pw${String.fromCharCode(0xdc00)}@example.org/notes`;
  await withNativeURL(async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    open.mockClear();
    const openConversation = jest.fn();
    await renderNavigation(
      <KiConversationList
        items={[{ ...items[0], href }]}
        onKiOpenConversation={openConversation}
      />,
      groups,
    );
    await fireEvent.press(screen.getByRole('link', { name: 'Release notes' }));
    expect(open.mock.calls).toEqual([['https://name%EF%BF%BD:pw%EF%BF%BD@example.org/notes']]);
    expect(openConversation).not.toHaveBeenCalled();
  });
});

it('S8 does not route declarative or unsupported destinations', async () => {
  const route = jest.fn();
  const open = jest.fn();
  const options = { onNavigate: route };
  const view = await renderNavigation(
    <KiConversationList
      itemsJson={JSON.stringify([{ ...items[0], href: '/release' }])}
      onKiOpenConversation={open}
    />,
    groups,
    options,
  );
  await fireEvent.press(action('Release notes'));
  await view.rerender(
    navigationThemed(
      <KiConversationList
        items={[{ ...items[0], href: 'javascript:invalid' }]}
        onKiOpenConversation={open}
      />,
      groups,
      options,
    ),
  );
  await fireEvent.press(action('Release notes'));
  expect(route).not.toHaveBeenCalled();
  expect(open.mock.calls).toEqual([[{ id: 'release' }], [{ id: 'release' }]]);
});

it.each([
  'https://example.com:99999/help',
  'https://xn--tešla.example/help',
  '\u0001//example.org/chart',
])('S8 keeps the malformed destination %s on the native open action', async (href) => {
  await withNativeURL(async () => {
    const open = jest.fn();
    const route = jest.fn();
    await renderNavigation(
      <KiConversationList items={[{ ...items[0], href }]} onKiOpenConversation={open} />,
      groups,
      { onNavigate: route },
    );
    await fireEvent.press(action('Release notes'));
    expect(open.mock.calls).toEqual([[{ id: 'release' }]]);
    expect(route).not.toHaveBeenCalled();
  });
});

it('S9 includes metadata in the native name independently of VoiceOver hints', async () => {
  await renderNavigation(
    <KiConversationList
      current="release"
      items={[
        { ...items[0], metadata: '4 Dec · Ada' },
        { ...items[1], title: 'Release notes', metadata: '2 Dec · Sam' },
      ]}
    />,
    groups,
  );
  expect(screen.getByText('4 Dec · Ada')).toBeOnTheScreen();
  expect(action('Release notes, 4 Dec · Ada, current page')).toBeOnTheScreen();
  expect(action('Release notes, 2 Dec · Sam')).toBeOnTheScreen();
});

it.each([
  ['4 Dec · Ada', 'Pin', { id: 'release', pinned: true }],
  ['2 Dec · Sam', 'Unpin', { id: 'chart', pinned: false }],
] as const)(
  'S4 S9 opens options for the matching conversation named by %s',
  async (metadata, label, detail) => {
    const pin = jest.fn();
    await renderNavigation(
      <KiConversationList
        items={[
          { ...items[0], metadata: '4 Dec · Ada' },
          { ...items[1], title: 'Release notes', metadata: '2 Dec · Sam' },
        ]}
        onKiPin={pin}
      />,
      groups,
      noMotion,
    );

    await fireEvent.press(
      screen.getByRole('button', { name: `Options for Release notes, ${metadata}` }),
    );
    await fireEvent.press(screen.getByRole('menuitem', { name: label }));
    expect(pin.mock.calls).toEqual([[detail]]);
  },
);

it('S5 paints and clears the shared keyboard focus ring on history options', async () => {
  const ring = '#226699';
  await renderNavigation(<KiConversationList items={items} />, groups, {
    tokens: { 'ki-focus-ring-color': ring },
  });
  const opener = action('Options for Release notes');
  await fireEvent(opener, 'focus');
  expect(opener).toHaveStyle({ outlineColor: ring });
  await fireEvent(opener, 'blur');
  expect(opener).not.toHaveStyle({ outlineColor: ring });
});

it.each(themeProfiles)('S2 paints a readable, themed search field in %o', async (profile) => {
  const theme = themeSelector(profile.name)(profile);
  await renderNavigation(
    <KiConversationList items={items} searchable />,
    themeGroups(
      profile.name,
      'ki-conversation-list',
      'ki-menu',
      'ki-menu-item',
      'ki-input',
      'ki-button',
      'ki-icon',
      'ki-icon-button',
      'ki-spinner',
    ),
    { theme: () => theme },
  );
  const search = screen.getByLabelText('Search chats');
  const shell = search.parent;
  if (!shell) throw new Error('Expected input shell');
  const paint = styles(shell);
  expect(styles(search).minWidth).toBeGreaterThanOrEqual(44);
  expect(
    formContrast(
      String(search.props.placeholderTextColor),
      String(paint.backgroundColor),
      theme.tokens['ki-surface-base'],
    ),
  ).toBeGreaterThanOrEqual(4.5);
  expect(paint.borderTopWidth).toBe(profile.name === 'material3' ? 0 : 1);
  expect(paint.borderBottomWidth).toBe(profile.name === 'material3' ? 2 : 1);
  expect(shell.queryAll((node) => node.type.startsWith('RNSVGSvgView'))).toHaveLength(1);
  await fireEvent.changeText(search, 'chart');
  expect(screen.queryByText('Release notes')).toBeNull();
  expect(screen.getByText('Chart review')).toBeOnTheScreen();
});

it('S1 S9 uses a running indicator and stronger hierarchy in the history', async () => {
  await renderNavigation(<KiConversationList items={[{ ...items[0], running: true }]} />, groups);
  expect(screen.getByRole('progressbar', { name: 'Agent working' })).toBeOnTheScreen();
  expect(screen.queryByText('Agent working')).toBeNull();
  expect(styles(screen.getByRole('header', { name: 'Chats' })).fontWeight).toBe(800);
  expect(styles(screen.getByRole('header', { name: 'Today' }))).toMatchObject({
    fontWeight: 700,
    textTransform: 'uppercase',
  });
});

it('S4 S9 paints the Material 3 current row and outlined action controls', async () => {
  const theme = themeSelector('material3');
  await renderNavigation(
    <KiConversationList items={items} current="release" />,
    themeGroups(
      'material3',
      'ki-conversation-list',
      'ki-menu',
      'ki-menu-item',
      'ki-button',
      'ki-spinner',
      'ki-icon-button',
      'ki-icon',
    ),
    { theme },
  );
  const current = action('Release notes, current page');
  expect(styles(current)).toMatchObject({ backgroundColor: '#eaddff', borderRadius: 9999 });
  for (const name of ['New chat', 'Options for Release notes']) {
    expect(styles(action(name))).toMatchObject({
      borderRadius: 9999,
      borderColor: '#b69df8',
      minWidth: 44,
      minHeight: 44,
    });
  }
});

it('S2 finds an accented title from an unaccented search', async () => {
  await renderNavigation(
    <KiConversationList
      items={[
        { id: 'song', title: 'Canción nueva', updated: Date.now() },
        { id: 'chart', title: 'Chart review', updated: Date.now() },
      ]}
      searchable
    />,
    groups,
  );
  await fireEvent.changeText(screen.getByLabelText('Search chats'), 'cancion');
  expect(screen.getByText('Canción nueva')).toBeOnTheScreen();
  expect(screen.queryByText('Chart review')).not.toBeOnTheScreen();
});
