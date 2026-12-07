import { expectTextWeight } from '../../../browser-tests/design-rules';
// @spec:191-ki-page-header
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-page-header.js';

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
  return required(fixture.querySelector('ki-page-header'));
}

const header =
  '<ki-page-header heading="Deployments" description="Every release"><nav slot="breadcrumb" aria-label="Location"><a href="#projects">Projects</a></nav><button slot="actions" tabindex="0">Deploy</button><a slot="tabs" href="#history" tabindex="0">History</a></ki-page-header>';

it('S1: moves the actions below the title as the container narrows', async () => {
  const host = mount(header);
  host.style.inlineSize = '40rem';
  const heading = page.getByRole('heading', { name: 'Deployments' });
  await expect.element(heading).toBeVisible();
  const actions = page.getByRole('button', { name: 'Deploy' });
  await expect.element(actions).toBeVisible();
  const verticalGap = () =>
    actions.element().getBoundingClientRect().top -
    heading.element().getBoundingClientRect().bottom;
  expect(verticalGap()).toBeLessThan(0);
  host.style.inlineSize = '16rem';
  await expect.poll(verticalGap).toBeGreaterThan(0);
  await expect.element(actions).toBeVisible();
});

it('S2: visits the actions after the breadcrumb and before the bottom navigation', async () => {
  mount(header);
  const projects = page.getByRole('link', { name: 'Projects' });
  const deploy = page.getByRole('button', { name: 'Deploy' });
  const history = page.getByRole('link', { name: 'History' });
  await expect.element(projects).toBeVisible();
  expect(deploy.element()).toBeVisible();
  (projects.element() as HTMLElement).focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(deploy.element());
  await userEvent.tab();
  expect(document.activeElement).toBe(history.element());
});

it('S3: provides a level-one heading and preserves the named breadcrumb', async () => {
  mount(header);
  await expect.element(page.getByRole('heading', { name: 'Deployments', level: 1 })).toBeVisible();
  await expect.element(page.getByRole('navigation', { name: 'Location' })).toBeVisible();
  await expectAccessible(fixture);
});

it('reveals an action added after render and hides the group when it is removed', async () => {
  const host = mount('<ki-page-header heading="Deployments"></ki-page-header>');
  const group = () => host.shadowRoot?.querySelector<HTMLElement>('[part="actions"]');
  await expect.poll(() => group()?.hidden).toBe(true);

  const action = document.createElement('button');
  action.slot = 'actions';
  action.textContent = 'Deploy';
  host.append(action);
  await expect.element(page.getByRole('button', { name: 'Deploy' })).toBeVisible();

  action.remove();
  await expect.poll(() => group()?.hidden).toBe(true);
});

it('S4: paints the reassigned heading ink', async () => {
  const host = mount(header);
  host.style.setProperty('--ki-page-header-heading-fg', 'rgb(33, 54, 80)');
  const heading = page.getByRole('heading', { name: 'Deployments' });
  await expect.element(heading).toBeVisible();
  expect(getComputedStyle(heading.element()).color).toBe('rgb(33, 54, 80)');
});

it('keeps the site banner as the only banner beside an embedded header', async () => {
  const wrapper = document.createElement('div');
  wrapper.innerHTML =
    '<header aria-label="Site">Site</header><div><ki-page-header heading="Release notes" heading-level="2"></ki-page-header></div>';
  fixture.before(wrapper);
  try {
    await expect
      .element(page.getByRole('heading', { name: 'Release notes', level: 2 }))
      .toBeVisible();
    expect(page.getByRole('banner').elements()).toEqual([wrapper.querySelector('header')]);
  } finally {
    wrapper.remove();
  }
});

it('S5 uses the onmars body text weight', async () => {
  const host = mount(header);
  await expect.poll(() => host.shadowRoot?.querySelector('[part="description"]')).toBeTruthy();
  expectTextWeight(required(host.shadowRoot?.querySelector('[part="description"]')), 'body');
});
