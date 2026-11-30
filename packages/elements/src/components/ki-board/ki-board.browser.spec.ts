// @spec:233-ki-board
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible } from '../../../browser-tests/axe';

const fixture = document.createElement('main');
const styles = document.createElement('style');

beforeAll(() => {
  defineAllComponents();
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

function board() {
  fixture.innerHTML = `<ki-board label="Sprint">
    <ki-board-column id="todo" label="To do"><ki-board-card id="plan">Plan</ki-board-card></ki-board-column>
    <ki-board-column id="doing" label="Doing" wip-limit="1"><ki-board-card id="build">Build</ki-board-card></ki-board-column>
  </ki-board>`;
  return fixture.firstElementChild as HTMLElement;
}

async function pickUp() {
  const grip = page.getByRole('button', { name: 'Move Plan' });
  await expect.element(grip).toBeVisible();
  (grip.element() as HTMLElement).focus();
  await userEvent.keyboard(' [ArrowRight][ArrowDown]');
}

const destination = { id: 'plan', from: 'todo', to: 'doing', index: 1 };

it('S1: dragging a card requests an ordered move without moving the card', async () => {
  const element = board();
  const requests = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-card-move', requests);
  const handle = page.getByRole('button', { name: 'Move Plan' });
  await expect.element(handle).toBeVisible();
  const build = fixture.querySelector('#build');
  if (!build) throw new Error('Missing Build card');
  const target = build.getBoundingClientRect();
  await userEvent.pointer([
    { target: handle, keys: '[MouseLeft>]' },
    { target: build, coords: { x: target.width / 2, y: target.height - 2 }, keys: '[/MouseLeft]' },
  ]);
  expect((requests.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual(
    destination,
  );
  expect(fixture.querySelector('#todo > #plan')).toBeTruthy();
});

it('S2: the keyboard requests the same destination and announces it', async () => {
  const element = board();
  const requests = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-card-move', requests);
  await pickUp();
  await userEvent.keyboard(' ');
  expect((requests.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual(
    destination,
  );
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent('Move requested: Plan to Doing, position 2');
});

it('S3: Escape cancels the proposed move', async () => {
  const element = board();
  const requests = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-card-move', requests);
  await pickUp();
  await userEvent.keyboard('[Escape]');
  expect(requests).not.toHaveBeenCalled();
  expect(fixture.querySelector('#todo > #plan')).toBeTruthy();
  await expect.element(page.getByRole('status')).toHaveTextContent('Move cancelled: Plan');
});

it('S4: the move menu requests the selected insertion point', async () => {
  const element = board();
  const requests = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-card-move', requests);
  await page.getByRole('button', { name: 'Move to: Plan' }).click();
  await page.getByRole('button', { name: 'Doing, position 2' }).click();
  expect((requests.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual(
    destination,
  );
});

it('S5: an over-limit lane exposes its count, limit and state', async () => {
  board();
  fixture
    .querySelector('#doing')
    ?.insertAdjacentHTML('beforeend', '<ki-board-card id="test">Test</ki-board-card>');
  await expect.element(page.getByRole('region', { name: 'Doing' })).toBeVisible();
  await expect.element(page.getByText('2 cards, limit 1, over limit')).toBeVisible();
  await expectAccessible(fixture);
});

it('S6: the lane surface follows its component token', async () => {
  const element = board();
  element.style.setProperty('--ki-board-column-bg', 'rgb(225, 228, 230)');
  const lane = page.getByRole('region', { name: 'To do' });
  await expect.element(lane).toBeVisible();
  expect(getComputedStyle(lane.element()).backgroundColor).toBe('rgb(225, 228, 230)');
});

it('S7: host confirmation displays the new order and returns focus', async () => {
  const element = board();
  element.addEventListener('ki-card-move', () => {
    const plan = fixture.querySelector('#plan');
    if (plan) fixture.querySelector('#doing')?.append(plan);
  });
  await pickUp();
  await userEvent.keyboard(' ');
  expect(Array.from(fixture.querySelector('#doing')?.children ?? [], (card) => card.id)).toEqual([
    'build',
    'plan',
  ]);
  await expect.element(page.getByRole('button', { name: 'Move Plan' })).toHaveFocus();
});
