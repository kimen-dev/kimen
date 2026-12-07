// @spec:106-ki-sidebar
import { afterAll, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { installKimen, mount, uninstallKimen, unmountAll } from '../../../browser-tests/modes';

beforeAll(installKimen);
afterAll(async () => {
  unmountAll();
  await uninstallKimen();
});

it('S12 changes to rail width without animations under reduced motion', async () => {
  expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
  const fixture = await mount(`
    <ki-sidebar collapsible>
      <span slot="brand">Kimen</span>
      <ki-sidebar-item href="#home" current>Home</ki-sidebar-item>
      <ki-sidebar-item href="#inbox" count="12">Inbox</ki-sidebar-item>
      <button slot="footer" type="button" tabindex="0">Ana Garcia</button>
    </ki-sidebar>`);
  const sidebar = fixture.querySelector('ki-sidebar');
  const nav = sidebar?.shadowRoot?.querySelector('nav');
  if (!sidebar || !nav) throw new Error('Missing sidebar navigation');
  const toggle = page.getByRole('button', { name: 'Collapse sidebar' });
  await expect.element(toggle).toBeVisible();
  expect(getComputedStyle(toggle.element()).transitionDuration).toBe('0s');
  expect(sidebar.getBoundingClientRect().width).toBeCloseTo(240);

  await toggle.click();

  await expect.element(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  expect(sidebar.getBoundingClientRect().width).toBeCloseTo(64);
  expect(nav.getAnimations({ subtree: true })).toEqual([]);
});
