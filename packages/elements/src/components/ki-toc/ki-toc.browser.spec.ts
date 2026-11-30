// @spec:192-ki-toc
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-toc.js';

import { defineCustomElement as defineScroller } from '../../../dist/components/ki-scroller.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  defineScroller();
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
  '<ki-toc for="steps"></ki-toc><article id="steps" aria-label="Setup guide" tabindex="0" style="overflow:auto;block-size:10rem"><div style="min-block-size:15rem"><h2 id="install">Install</h2></div><div style="min-block-size:15rem"><h2 id="setup">Setup</h2><a href="#reference" tabindex="0">Read the reference</a></div><div style="min-block-size:15rem"><h2 id="reference">Reference</h2></div></article>';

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
    const region = required(fixture.querySelector('article'));
    const target = required(fixture.querySelector('#setup'));
    await expect
      .poll(() => Math.abs(target.getBoundingClientRect().top - region.getBoundingClientRect().top))
      .toBeLessThan(1);
    await userEvent.tab();
    expect(document.activeElement).toBe(
      page.getByRole('link', { name: 'Read the reference' }).element(),
    );
    expect(target).not.toHaveAttribute('tabindex');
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
  const links = page.getByRole('link', { name: 'Setup', exact: true });
  await expect
    .poll(() => links.elements().map((link) => new URL((link as HTMLAnchorElement).href).hash))
    .toEqual(['#setup']);
  const heading = document.createElement('h2');
  heading.textContent = 'Setup';
  required(fixture.querySelector('article')).append(heading);
  await expect.poll(() => links.elements().length).toBe(2);
  expect(links.elements().map((link) => new URL((link as HTMLAnchorElement).href).hash)).toEqual([
    '#setup',
    '#' + heading.id,
  ]);
  expect(heading.id).not.toBe('');
  expect(heading.id).not.toBe('setup');
  heading.remove();
  await expect
    .poll(() => links.elements().map((link) => new URL((link as HTMLAnchorElement).href).hash))
    .toEqual(['#setup']);
});

it('tracks the active heading in the shadow viewport of a ki-scroller', async () => {
  const [, content] = article.split('</ki-toc>');
  mount(
    '<ki-toc for="steps"></ki-toc><ki-scroller style="block-size:10rem">' +
      required(content).replace(' style="overflow:auto;block-size:10rem"', '') +
      '</ki-scroller>',
  );
  const install = page.getByRole('link', { name: 'Install' });
  await expect.element(install).toHaveAttribute('aria-current', 'location');
  const scroller = required(fixture.querySelector('ki-scroller'));
  const viewport = required(scroller.shadowRoot?.querySelector('[part="viewport"]'));
  const target = required(fixture.querySelector('#setup'));
  viewport.scrollTop = target.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
  await expect
    .element(page.getByRole('link', { name: 'Setup' }))
    .toHaveAttribute('aria-current', 'location');
});

it('marks the final heading at page end through a non-scrolling overflow wrapper', async () => {
  mount(
    '<ki-toc for="steps"></ki-toc><div style="overflow:auto"><article id="steps"><h2>Install</h2><div style="block-size:120vh"></div><h2>Reference</h2></article></div>',
  );
  await expect
    .element(page.getByRole('link', { name: 'Install' }))
    .toHaveAttribute('aria-current', 'location');
  const scroller = required(document.scrollingElement);
  const before = scroller.scrollTop;
  try {
    scroller.scrollTop = scroller.scrollHeight;
    await expect
      .element(page.getByRole('link', { name: 'Reference' }))
      .toHaveAttribute('aria-current', 'location');
  } finally {
    scroller.scrollTop = before;
  }
});

it('reindexes the default heading levels after removing levels', async () => {
  const host = mount(
    '<ki-toc for="steps" levels="4"></ki-toc><article id="steps"><h2>Install</h2><h4>Notes</h4></article>',
  );
  await expect.element(page.getByRole('link', { name: 'Notes' })).toBeVisible();
  host.removeAttribute('levels');
  await expect.element(page.getByRole('link', { name: 'Install' })).toBeVisible();
  await expect.element(page.getByRole('link', { name: 'Notes' })).not.toBeInTheDocument();
});

it('preserves the current route and query when a base element is present', async () => {
  const previousUrl = window.location.href;
  const previousState: unknown = window.history.state;
  const base = document.createElement('base');
  base.href = '/';
  document.head.prepend(base);
  window.history.replaceState(null, '', '/docs/release?format=short');
  try {
    mount(article);
    const setup = page.getByRole('link', { name: 'Setup' });
    await expect.element(setup).toBeVisible();
    expect(new URL((setup.element() as HTMLAnchorElement).href).pathname).toBe('/docs/release');
    await setup.click();
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(
      '/docs/release?format=short#setup',
    );
  } finally {
    window.history.replaceState(previousState, '', previousUrl);
    base.remove();
  }
});

it('paints the current destination with its selected surface', async () => {
  const host = mount(article);
  host.style.setProperty('--ki-toc-current-bg', 'rgb(233, 217, 202)');
  const install = page.getByRole('link', { name: 'Install' });
  await expect.element(install).toHaveAttribute('aria-current', 'location');
  await expect
    .poll(() => getComputedStyle(install.element()).backgroundColor)
    .toBe('rgb(233, 217, 202)');
  expect(
    getComputedStyle(page.getByRole('link', { name: 'Setup' }).element()).backgroundColor,
  ).not.toBe('rgb(233, 217, 202)');
});
