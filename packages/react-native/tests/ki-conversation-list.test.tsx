// @native:ki-conversation-list
// @spec:209-ki-conversation-list
import { KiConversationList } from '@kimen/react-native/ki-conversation-list';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as history } from '@kimen/react-native/theme/onmars/ki-conversation-list';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-menu-item';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { state } from './support.js';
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
];
const groups = [history, menu, item];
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
  expect(action('Release notes, current page')).toHaveStyle({ borderStartWidth: 1 });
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
    tokens: { 'ki-focus-ring-color': '#226699' },
  });
  const search = screen.getByLabelText('Search chats');
  await fireEvent(search, 'focus');
  expect(search).toHaveStyle({ outlineColor: '#226699', outlineWidth: 2 });
  await fireEvent(search, 'blur');
  expect(search).not.toHaveStyle({ outlineWidth: 2 });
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
