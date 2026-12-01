import { expect, it } from 'vitest';
import { commandGroups, matchesShortcut } from './ki-command-palette.search';

const commands = [
  { id: 'overview', label: 'Overview', group: 'Go to' },
  { id: 'deploy', label: 'Deploy', group: 'Actions' },
  { id: 'settings', label: 'Séttings', group: 'Go to' },
];

it('matches normalized subsequences and keeps commands grouped', () => {
  expect([...commandGroups(commands, 'stng', [], 'Recent')]).toEqual([
    [
      'Go to',
      [
        {
          ...commands[2],
          matches: [
            [0, 1],
            [2, 3],
            [5, 7],
          ],
        },
      ],
    ],
  ]);
  expect([...commandGroups(commands, '', [], 'Recent').keys()]).toEqual(['Go to', 'Actions']);
});

it('shows recent commands in last-used order without duplicates and ignores stale IDs', () => {
  const groups = commandGroups(commands, '', ['settings', 'removed', 'overview'], 'Recent');
  expect(groups.get('Recent')).toEqual([commands[2], commands[0]]);
  expect(groups.get('Actions')).toEqual([commands[1]]);
  expect(groups.has('Go to')).toBe(false);
});

it.each([
  ['Mod+K', false, { key: 'k', ctrlKey: true }, true],
  ['Mod+K', true, { key: 'k', ctrlKey: true }, false],
  ['Mod+Shift+K', true, { key: 'K', metaKey: true, shiftKey: true }, true],
  ['Mod+K', true, { key: 'k', metaKey: true, altKey: true }, false],
  ['Mod++K', false, { key: 'k', ctrlKey: true }, false],
  ['K', false, { key: 'k' }, false],
] as const)('matches a complete shortcut chord %s', (chord, apple, given, expected) => {
  const event = { ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, ...given };
  expect(matchesShortcut(chord, event, apple)).toBe(expected);
});

it('preserves vowel signs and includes only the intended Devanagari result', () => {
  const entries = [
    { id: 'yesterday', label: 'कल' },
    { id: 'family', label: 'कुल' },
  ];
  expect(
    commandGroups(entries, 'कुल', [], 'Recent')
      .get('')
      ?.map(({ id }) => id),
  ).toEqual(['family']);
});
