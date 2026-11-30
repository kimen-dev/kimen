// @spec:192-ki-toc
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-toc.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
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

function mount(markup: string): HTMLElement {
  fixture.innerHTML = markup;
  return required(fixture.querySelector('ki-toc'));
}

const article =
  '<ki-toc for="steps"></ki-toc><article id="steps" style="overflow:auto;block-size:10rem"><div style="min-block-size:15rem"><h2 id="install">Install</h2></div><div style="min-block-size:15rem"><h2 id="setup">Setup</h2></div><div style="min-block-size:15rem"><h2 id="reference">Reference</h2></div></article>';

it('S1: tracks a section when a nested scroll region moves', async () => {
  mount(article);
  const setup = page.getByRole('link', { name: 'Setup' });
  await expect.element(setup).toBeVisible();
  const region = required(fixture.querySelector('article'));
  const target = required(fixture.querySelector('#setup'));
  region.scrollTop += target.getBoundingClientRect().top - region.getBoundingClientRect().top;
  await expect.element(setup).toHaveAttribute('aria-current', 'location');
});

it('S2: focuses the destination heading on Enter', async () => {
  mount(article);
  const setup = page.getByRole('link', { name: 'Setup' });
  await expect.element(setup).toBeVisible();
  const media = commands as unknown as {
    emulateReducedMotion(mode: 'reduce' | null): Promise<void>;
  };
  const previousUrl = window.location.href;
  const previousState: unknown = window.history.state;
  await media.emulateReducedMotion('reduce');
  try {
    (setup.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(fixture.querySelector('#setup'));
    expect(required(fixture.querySelector('article')).scrollTop).toBeGreaterThan(0);
  } finally {
    window.history.replaceState(previousState, '', previousUrl);
    await media.emulateReducedMotion(null);
  }
});

it('S3: exposes a named landmark and one current location', async () => {
  const host = mount(article);
  await expect.element(page.getByRole('navigation', { name: 'On this page' })).toBeVisible();
  await expect
    .element(page.getByRole('link', { name: 'Install' }))
    .toHaveAttribute('aria-current', 'location');
  expect(required(host.shadowRoot).querySelectorAll('[aria-current]')).toHaveLength(1);
  await expectAccessible(fixture);
});

it('S4: paints the reassigned current entry ink', async () => {
  const host = mount(article);
  host.style.setProperty('--ki-toc-current-fg', 'rgb(33, 54, 80)');
  const current = page.getByRole('link', { name: 'Install' });
  await expect.element(current).toHaveAttribute('aria-current', 'location');
  expect(getComputedStyle(current.element()).color).toBe('rgb(33, 54, 80)');
});

it('S5: indexes a newly added same-named heading with a unique destination', async () => {
  mount(article);
  const heading = document.createElement('h2');
  heading.textContent = 'Setup';
  required(fixture.querySelector('article')).append(heading);
  const links = page.getByRole('link', { name: 'Setup', exact: true });
  await expect.poll(() => links.elements().length).toBe(2);
  expect(links.elements().map((link) => link.getAttribute('href'))).toEqual([
    '#setup',
    '#' + heading.id,
  ]);
  expect(heading.id).not.toBe('');
});
