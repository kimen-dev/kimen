// @spec:106-ki-sidebar
import tokens from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';

const fixture = document.createElement('main');
fixture.id = 'sidebar-group-fixture';
const style = document.createElement('style');
const { ariaSnapshot, emulateReducedMotion } = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  defineAllComponents();
  style.textContent = tokens;
  document.head.append(style);
  document.body.append(fixture);
});
afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});
afterAll(() => {
  style.remove();
  fixture.remove();
});

it('S3 exposes one named landmark, a labelled group list and a current page', async () => {
  fixture.innerHTML = `<ki-sidebar label="Main">
    <ki-sidebar-item href="#home">Home</ki-sidebar-item>
    <ki-sidebar-group label="Workspace">
      <ki-sidebar-item href="#members" current>Members</ki-sidebar-item>
    </ki-sidebar-group>
  </ki-sidebar>`;
  const members = page.getByRole('link', { name: 'Members' });
  await expect.element(members).toHaveAttribute('aria-current', 'page');
  await expect.element(members).toHaveAttribute('href', '#members');
  await expect.element(page.getByRole('navigation')).toHaveLength(1);
  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  await expect.element(page.getByRole('list', { name: 'Workspace' })).toBeVisible();
  const snapshot = await ariaSnapshot('#sidebar-group-fixture');
  expect(snapshot).toMatch(/- navigation "Main":/);
  expect(snapshot).toMatch(/- heading "Workspace" \[level=2\]/);
  expect(snapshot).toMatch(/- list "Workspace":\n\s+- listitem:\n\s+- link "Members"/);
  await expectAccessible(fixture);
});

it('S15 separates the title from the current fill and keeps it closer to its own group', async () => {
  fixture.innerHTML = `<ki-sidebar label="Main">
    <span slot="brand">Kimen</span>
    <ki-sidebar-group label="Start">
      <ki-sidebar-item href="#home">Home</ki-sidebar-item>
    </ki-sidebar-group>
    <ki-sidebar-group label="Workspace">
      <ki-sidebar-item href="#members" current>Members</ki-sidebar-item>
      <ki-sidebar-item href="#billing">Billing</ki-sidebar-item>
    </ki-sidebar-group>
  </ki-sidebar>`;
  const title = page.getByRole('heading', { name: 'Workspace' });
  const firstTitle = page.getByRole('heading', { name: 'Start' });
  const current = page.getByRole('link', { name: 'Members' });
  await expect.element(current).toHaveAttribute('aria-current', 'page');
  await expect.element(page.getByRole('link', { name: 'Home' })).toBeVisible();
  await expect.element(page.getByRole('link', { name: 'Billing' })).toBeVisible();
  const textBounds = (element: Element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  };
  const [previous, first, second] = fixture.querySelectorAll('ki-sidebar-item');
  if (!previous || !first || !second) throw new Error('Missing sidebar destinations');
  const heading = textBounds(title.element());
  const gapAfter = textBounds(first).top - heading.bottom;
  expect(gapAfter).toBeLessThan(heading.top - textBounds(previous).bottom);
  expect(gapAfter).toBeGreaterThanOrEqual(textBounds(second).top - textBounds(first).bottom);
  expect(current.element().getBoundingClientRect().top - heading.bottom).toBeGreaterThan(4);
  try {
    await emulateReducedMotion('reduce');
    const sidebar = fixture.querySelector('ki-sidebar');
    if (!sidebar) throw new Error('Missing sidebar fixture');
    sidebar.style.setProperty('--ki-sidebar-group-label-padding-block-start', '20px');
    sidebar.style.setProperty('--ki-sidebar-group-label-padding-block-end', '10px');
    expect(getComputedStyle(firstTitle.element()).paddingBlockStart).toBe('0px');
    expect(getComputedStyle(title.element()).paddingBlockStart).toBe('20px');
    expect(getComputedStyle(title.element()).paddingBlockEnd).toBe('10px');
  } finally {
    await emulateReducedMotion(null);
  }
});
