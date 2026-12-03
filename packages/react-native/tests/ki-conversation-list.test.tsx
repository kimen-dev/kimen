// @native:ki-conversation-list
// @spec:209-ki-conversation-list
import { KiConversationList } from '@kimen/react-native/ki-conversation-list';
import { tokens as history } from '@kimen/react-native/theme/onmars/ki-conversation-list';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-menu-item';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { state } from './support.js';
import { action, modal } from './overlay-support.js';
import { renderNavigation } from './navigation-support.js';

const items = [
  { id: 'release', title: 'Release notes', updated: Date.now() },
  { id: 'chart', title: 'Chart review', updated: Date.now(), pinned: true },
];
const groups = [history, menu, item];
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
