import { expect, it } from 'vitest';
import { absoluteHttpDestination as nativeDestination } from '../../utils/url-scheme.native';
import {
  conversationDeleteFocus,
  conversationRename,
  conversationRowAction,
  groupConversations,
  isCurrentConversation,
} from './ki-conversation-list.data';
import { conversationHref } from './ki-conversation-list.href';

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

it('S8 recognizes HTTP destinations with valid authorities', () => {
  const item = { id: 'release', title: 'Release notes', updated: 0 };
  for (const href of [
    'HTTPS://example.com:65535/help',
    'https://[::1]:8080/help',
    'https://münich.example/help',
    'https://%65xample.com/help',
    'https://example.com/Draft notes',
  ]) {
    expect(conversationHref({ ...item, href }, true)).toBe(new URL(href).href);
  }
  for (const href of [
    'https://example.com:99999/help',
    'https://[::1]:65536/help',
    'https://[::22222]/help',
    'https://999.0.0.1/help',
    'https://:443/help',
    'https://xn--tešla.example/help',
  ]) {
    expect(conversationHref({ ...item, href }, true)).toBeUndefined();
  }
});

it('S8 preserves literal paths and the last authority separator in valid destinations', () => {
  const item = { id: 'release', title: 'Release notes', updated: 0 };
  for (const href of ['123:release', 'draft%20notes:release']) {
    expect(conversationHref({ ...item, href }, true)).toBe(href);
  }
  expect(conversationHref({ ...item, href: 'https://a@b@example.com/release' }, true)).toBe(
    'https://a%40b@example.com/release',
  );
});

it('S8 rejects control characters before classifying a destination', () => {
  const href = '\u0001//example.org/chart';
  expect(new URL(href, 'https://app.example.org')).toHaveProperty('host', 'example.org');
  expect(
    conversationHref({ id: 'release', title: 'Release notes', updated: 0, href }, true),
  ).toBeUndefined();
});

it('S8 treats a colon after a space as a relative path', () => {
  const base = 'https://app.example.org/history/';
  const href = 'Release notes: v2';
  const destination = conversationHref(
    { id: 'release', title: 'Release notes', updated: 0, href },
    true,
  );
  expect(destination).toBe('Release%20notes:%20v2');
  expect(new URL(destination ?? '', base).href).toBe(new URL(href, base).href);
});

it('S8 matches browser serialization on a web and native destination corpus', () => {
  const item = { id: 'release', title: 'Release notes', updated: 0 };
  for (const href of [
    'https://example.com/notes-\ud800',
    'https://example.com/notes-\udc00',
    'https://example.com/notes?draft=\ud800&author=\udc00#preview-\ud800',
    'https://example.com/notes-😀',
    'HTTPS://example.com:443/a/../Draft notes',
    'https://[::1]:8080/a%20b',
    'https://%65xample.com/help',
    'https://münich.example/help',
  ]) {
    const expected = new URL(href).href;
    expect(conversationHref({ ...item, href }, true), href).toBe(expected);
    expect(nativeDestination(href), href).toBe(expected);
  }
  const base = 'https://app.example.org/history/';
  for (const href of [
    'Release notes: v2',
    '123:release',
    'K:release',
    'ſ:status',
    '../Draft notes: v2',
    './notes-\ud800?q=\udc00#end-\ud800',
    '/archive?q=release notes',
    '#release notes',
  ]) {
    const destination = conversationHref({ ...item, href }, true);
    expect(destination, href).toBeDefined();
    expect(new URL(destination ?? '', base).href).toBe(new URL(href, base).href);
    expect(destination).not.toMatch(/[\ud800-\udfff]/u);
  }
});

it('S8 matches browser serialization for isolated surrogates in credentials', () => {
  const item = { id: 'release', title: 'Release notes', updated: 0 };
  for (const href of [
    'https://name\ud800@example.org/notes',
    'https://name:pw\udc00@example.org/notes',
    'https://👋\ud800:pw\udc00@example.org/notes',
  ]) {
    const expected = new URL(href).href;
    expect(conversationHref({ ...item, href }, true), href).toBe(expected);
    expect(nativeDestination(href), href).toBe(expected);
  }
  for (const href of ['https://name@examp\ud800le.org/notes', 'https://a b@example.org/notes']) {
    expect(conversationHref({ ...item, href }, true), href).toBeUndefined();
    expect(nativeDestination(href), href).toBeUndefined();
  }
});
