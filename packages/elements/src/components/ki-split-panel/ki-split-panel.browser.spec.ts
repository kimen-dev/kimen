// @spec:193-ki-split-panel
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-split-panel.js';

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
  return required(fixture.querySelector('ki-split-panel'));
}

const split =
  '<ki-split-panel min="30" max="70" position="40" handle-label="Resize ticket list" style="inline-size:20rem;block-size:10rem"><section>Tickets</section><section>Details</section></ki-split-panel>';
const handle = () => page.getByRole('separator', { name: 'Resize ticket list' });

it('S1: clamps a captured drag and reports the committed ratio', async () => {
  const host = mount(split);
  const detail = vi.fn();
  host.addEventListener('ki-resize', (event) => {
    detail((event as CustomEvent<unknown>).detail);
  });
  await expect.element(handle()).toBeVisible();
  const rect = host.getBoundingClientRect();
  await userEvent.dragAndDrop(handle(), host, {
    targetPosition: { x: rect.width - 4, y: rect.height - 4 },
  });
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '70');
  expect(detail).toHaveBeenCalledExactlyOnceWith({ position: 70, collapsed: false });
  const primary = required(host.shadowRoot?.querySelector('[part="start"]'));
  const available = rect.width - handle().element().getBoundingClientRect().width;
  expect(primary.getBoundingClientRect().width / available).toBeCloseTo(0.7);
});

it('S2: reaches the configured limits with Home and End', async () => {
  mount(split);
  await expect.element(handle()).toBeVisible();
  (handle().element() as HTMLElement).focus();
  await userEvent.keyboard('{End}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '70');
  await userEvent.keyboard('{Home}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '30');
});

it('S3: exposes the separator orientation, value and controlled pane', async () => {
  const host = mount(split);
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '40');
  await expect.element(handle()).toHaveAttribute('aria-orientation', 'vertical');
  expect(
    host.shadowRoot?.getElementById(required(handle().element().getAttribute('aria-controls'))),
  ).toBeTruthy();
  await expectAccessible(fixture);
});

it('S4: paints the reassigned handle grip ink', async () => {
  const host = mount(split);
  host.style.setProperty('--ki-split-panel-grip-color', 'rgb(33, 54, 80)');
  await expect.element(handle()).toBeVisible();
  expect(
    getComputedStyle(required(required(host.shadowRoot).querySelector('[part="grip"]')))
      .backgroundColor,
  ).toBe('rgb(33, 54, 80)');
});

it('S5: collapses and restores the primary pane without losing its expanded ratio', async () => {
  mount(split);
  await expect.element(handle()).toBeVisible();
  (handle().element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '0');
  await expect.element(page.getByText('Tickets')).not.toBeVisible();
  await userEvent.keyboard('{Enter}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '40');
  await expect.element(page.getByText('Tickets')).toBeVisible();
});

it('resizes stacked panes in larger steps with Shift and the vertical arrows', async () => {
  const host = mount(split);
  host.setAttribute('orientation', 'vertical');
  await expect.element(handle()).toHaveAttribute('aria-orientation', 'horizontal');
  (handle().element() as HTMLElement).focus();
  await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
  await expect.element(handle()).toHaveAttribute('aria-valuenow', '50');
  const primary = required(host.shadowRoot?.querySelector('[part="start"]'));
  const secondary = required(host.shadowRoot?.querySelector('[part="end"]'));
  expect(primary.getBoundingClientRect().height).toBeCloseTo(
    secondary.getBoundingClientRect().height,
  );
});
