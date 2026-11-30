// @spec:201-ki-command
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectFocused } from '../../../browser-tests/release-focus';
import { defineCustomElement as define0 } from '../../../dist/components/ki-command.js';
import { defineCustomElement as define1 } from '../../../dist/components/ki-command-palette.js';

import type { KiCommandDetail } from '../ki-command-palette/ki-command-palette';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  define0();
  define1();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});
afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

it('S1: presents a grouped declaration and reports its value on Enter', async () => {
  fixture.innerHTML = `<ki-command-palette open>
    <ki-command value="settings" group="Go to">Settings</ki-command>
  </ki-command-palette>`;
  const palette = fixture.querySelector('ki-command-palette');
  if (!palette) throw new Error('Missing fixture palette.');
  const report = vi.fn();
  palette.addEventListener('ki-command', (event: CustomEvent<KiCommandDetail>) => {
    report(event.detail);
  });
  await expect
    .element(page.getByRole('group', { name: 'Go to' }).getByRole('option', { name: 'Settings' }))
    .toBeVisible();
  await expectFocused(page.getByRole('combobox'));
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => report.mock.calls).toEqual([[{ id: 'settings' }]]);
});
