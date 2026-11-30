import { expect, it } from 'vitest';
import { groupConversations } from './ki-conversation-list.data';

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
