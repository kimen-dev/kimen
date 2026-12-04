import { describe, expect, it } from 'vitest';
import { accountAvatar, accountSelection, plainAccountItem } from './ki-user-menu.selection';

describe('account menu transitions', () => {
  it('reports the value of a plain action', () => {
    expect(accountSelection('light', 'workspace', undefined)).toBe('workspace');
  });

  it('only reports a theme choice when it changes', () => {
    expect(accountSelection('light', '', 'dark')).toBe('dark');
    expect(accountSelection('dark', 'dark', 'dark')).toBe('');
  });

  it('allows plain actions only', () => {
    expect([undefined, 'item', 'radio', 'checkbox', ''].map(plainAccountItem)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });

  it('derives initials from a name and prefers an explicit portrait', () => {
    expect(accountAvatar('Ada Lovelace', '/old.png', '/new.png')).toEqual(['/new.png', 'AL']);
  });
});
