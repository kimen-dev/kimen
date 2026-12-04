import { expect, it } from 'vitest';
import {
  conversationDeleteFocus,
  conversationRename,
  conversationRowAction,
  groupConversations,
  isCurrentConversation,
} from './ki-conversation-list.data';

it('uses local calendar boundaries, sorts descending and keeps pinned chats first', () => {
  const date = (d: number, hour = 12) => new Date(2026, 10, d, hour);
  const items = [20, 24, 29, 30].map((day) => ({
    id: String(day),
    title: String(day),
    updated: date(day).getTime(),
  }));
  expect(
    groupConversations(
      [...items, { id: 'pin', title: 'Pinned', updated: 0, pinned: true }],
      '',
      date(30, 0),
      'en',
    ).map(({ key, items }) => [key, items.map(({ id }) => id)]),
  ).toEqual([
    ['pinned', ['pin']],
    ['today', ['30']],
    ['yesterday', ['29']],
    ['recent', ['24']],
    ['2026-10', ['20']],
  ]);
});

it('ignores invalid entries and filters titles case insensitively', () => {
  expect(
    groupConversations(
      [null, { id: 'a', title: 'Chart', updated: '2026-11-30T12:00:00Z' }],
      ' chart ',
      new Date(),
      'en',
    ).flatMap(({ items }) => items.map(({ id }) => id)),
  ).toEqual(['a']);
});

it('S4 S5 S6 keeps row identity across editing, pinning and deletion', () => {
  const item = { id: 'release', title: 'Release notes', updated: 0, pinned: true };
  expect(isCurrentConversation(item, 'release')).toBe(true);
  expect(isCurrentConversation(item, 'another')).toBe(false);
  expect(conversationRowAction('rename', item)).toEqual({
    kind: 'rename',
    id: 'release',
    draft: 'Release notes',
  });
  expect(conversationRowAction('pin', item)).toEqual({ kind: 'pin', id: 'release', pinned: false });
  expect(conversationRowAction('delete', item)).toEqual({ kind: 'delete', item });
  expect(conversationRowAction('open', item)).toBeUndefined();
  expect(conversationRename(item, '  Release draft  ')).toEqual({
    id: 'release',
    title: 'Release draft',
  });
  expect(conversationRename(item, ' Release notes')).toBeUndefined();
  expect(conversationDeleteFocus(['a', 'release', 'b', 'c'], 'release')).toEqual(['b', 'c', 'a']);
});
