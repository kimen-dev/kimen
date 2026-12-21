import { expect, it } from 'vitest';
import { nativeGenUiMap } from '../src/generated/genui-map.ts';

it.each([
  ['ki-confirmation', ['ki-button', 'ki-checkbox', 'ki-spinner']],
  ['ki-conversation-list', ['ki-menu']],
  ['ki-markdown', ['ki-button', 'ki-code-block', 'ki-copy-button', 'ki-note']],
  ['ki-toolbar', ['ki-menu', 'ki-menu-group', 'ki-menu-item']],
  ['ki-user-menu', ['ki-avatar', 'ki-menu', 'ki-menu-group', 'ki-menu-item']],
  ['ki-wizard', ['ki-form', 'ki-wizard-step']],
])('preserves the reviewed theme groups for deferred views used by %s', (tag, groups) => {
  expect(nativeGenUiMap[tag].themeGroups).toEqual(expect.arrayContaining(groups));
});

it('keeps form clients on their existing token group when the built-in actions share button paint', () => {
  expect(nativeGenUiMap['ki-form'].themeGroups).toEqual(['ki-form']);
});
