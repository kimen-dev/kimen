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
  '<ki-page-header heading="Deployments" description="Every release"><nav slot="breadcrumb" aria-label="Location"><a href="#projects">Projects</a></nav><button slot="actions" tabindex="0">Deploy</button><a slot="tabs" href="#history">History</a></ki-page-header>';

it('S1: moves the actions below the title as the container narrows', async () => {
  const host = mount(header);
  host.style.inlineSize = '16rem';
  const heading = page.getByRole('heading', { name: 'Deployments' });
  await expect.element(heading).toBeVisible();
  const actions = page.getByRole('button', { name: 'Deploy' }).element();
  expect(actions.getBoundingClientRect().top).toBeGreaterThan(
    heading.element().getBoundingClientRect().bottom,
  );
  await expect.element(page.getByRole('button', { name: 'Deploy' })).toBeVisible();
});

it('S2: visits the actions after the breadcrumb and before the bottom navigation', async () => {
  mount(header);
  const projects = page.getByRole('link', { name: 'Projects' });
  await expect.element(projects).toBeVisible();
  (projects.element() as HTMLElement).focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(page.getByRole('button', { name: 'Deploy' }).element());
});

it('S3: provides a level-one heading and preserves the named breadcrumb', async () => {
  mount(header);
  await expect.element(page.getByRole('heading', { name: 'Deployments', level: 1 })).toBeVisible();
  await expect.element(page.getByRole('navigation', { name: 'Location' })).toBeVisible();
  await expectAccessible(fixture);
});

it('S4: paints the reassigned heading ink', async () => {
  const host = mount(header);
  host.style.setProperty('--ki-page-header-heading-fg', 'rgb(33, 54, 80)');
  const heading = page.getByRole('heading', { name: 'Deployments' });
  await expect.element(heading).toBeVisible();
  expect(getComputedStyle(heading.element()).color).toBe('rgb(33, 54, 80)');
});
