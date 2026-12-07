// @spec:233-ki-board
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectFocused } from '../../../browser-tests/release-focus';
import { paintContrast } from '../../../browser-tests/contracts';

interface Point {
  x: number;
  y: number;
}
const browser = commands as unknown as {
  pressAndReleasePointer(
    start: Point,
    end: Point,
    whilePressed?: { key?: string; milliseconds?: number },
  ): Promise<void>;
};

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
  document.documentElement.removeAttribute('data-ki-contrast');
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

it('keeps the end insertion line inside the rounded lane', async () => {
  board();
  await pickUp();
  const column = fixture.querySelector('#doing');
  if (!column) throw new Error('Missing Doing column');
  await expect.poll(() => column.getAttribute('data-board-drop')).toBe('end');
  const lane = column.shadowRoot?.querySelector('[part="lane"]');
  if (!lane) throw new Error('Missing lane');
  const marker = getComputedStyle(lane, '::before');
  const padding = getComputedStyle(lane).paddingInlineStart;
  expect(marker.insetInlineStart).toBe(padding);
  expect(marker.insetInlineEnd).toBe(padding);
});

function point(target: Element, y = 0.5): Point {
  const box = target.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height * y };
}

async function dragPlan(end: Point, whilePressed?: { key?: string; milliseconds?: number }) {
  const handle = page.getByRole('button', { name: 'Move Plan' });
  await expect.element(handle).toBeVisible();
  await browser.pressAndReleasePointer(point(handle.element()), end, whilePressed);
}

it('S1: dragging a card requests one ordered move without moving the card', async () => {
  const element = board();
  const requests = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-card-move', requests);
  const build = page.getByRole('button', { name: 'Move Build' });
  await expect.element(build).toBeVisible();
  const card = fixture.querySelector('#build');
  if (!card) throw new Error('Missing Build card');
  await dragPlan(point(card, 0.9));
  expect(requests).toHaveBeenCalledTimes(1);
  expect((requests.mock.calls[0]?.[0] as CustomEvent<unknown>).detail).toEqual(destination);
  expect(fixture.querySelector('#todo > #plan')).toBeTruthy();
});

it('S3: Escape releases pointer capture and cancels an active drag', async () => {
  const element = board();
  const requests = vi.fn();
  const captureLost = vi.fn();
  element.addEventListener('ki-card-move', requests);
  const grip = page.getByRole('button', { name: 'Move Plan' });
  await expect.element(grip).toBeVisible();
  grip.element().addEventListener('lostpointercapture', captureLost);
  await expect.element(page.getByRole('button', { name: 'Move Build' })).toBeVisible();
  const build = fixture.querySelector('#build');
  if (!build) throw new Error('Missing Build card');
  await dragPlan(point(build, 0.9), { key: 'Escape' });
  expect(requests).not.toHaveBeenCalled();
  expect(captureLost).toHaveBeenCalledTimes(1);
  await expect
    .element(page.getByRole('status').filter({ hasText: 'Move cancelled: Plan' }))
    .toHaveTextContent('Move cancelled: Plan');
});

it('S8: does not drop into the clipped part of a lane', async () => {
  const element = board();
  const sheet = document.createElement('style');
  sheet.textContent = 'ki-board::part(lanes) { block-size: 90px; }';
  fixture.prepend(sheet);
  const requests = vi.fn();
  element.addEventListener('ki-card-move', requests);
  await expect.element(page.getByRole('button', { name: 'Move Build' })).toBeVisible();
  const lane = fixture.querySelector('#doing');
  const viewport = element.shadowRoot?.querySelector('[part="lanes"]');
  if (!lane || !viewport) throw new Error('Missing lane viewport');
  const end = { ...point(lane), y: viewport.getBoundingClientRect().bottom + 12 };
  expect(end.y).toBeLessThan(lane.getBoundingClientRect().bottom);
  await dragPlan(end);
  expect(requests).not.toHaveBeenCalled();
});

it.each(['lanes', 'ancestor'])(
  'S9: scrolls %s vertically when a drag holds at its edge',
  async (kind) => {
    const element = board();
    fixture
      .querySelector('#doing')
      ?.insertAdjacentHTML(
        'beforeend',
        Array.from(
          { length: 8 },
          (_, index) => `<ki-board-card>Item ${String(index)}</ki-board-card>`,
        ).join(''),
      );
    const sheet = document.createElement('style');
    sheet.textContent =
      kind === 'lanes'
        ? 'ki-board::part(lanes) { block-size: 120px; }'
        : '.board-scroll { block-size: 120px; overflow: auto; }';
    fixture.prepend(sheet);
    const outer = document.createElement('div');
    outer.className = 'board-scroll';
    if (kind === 'ancestor') {
      fixture.append(outer);
      outer.append(element);
    }
    await expect.element(page.getByRole('button', { name: 'Move Build' })).toBeVisible();
    const scroller = kind === 'lanes' ? element.shadowRoot?.querySelector('[part="lanes"]') : outer;
    const lane = fixture.querySelector('#doing');
    if (!lane || !scroller) throw new Error('Missing lane viewport');
    await dragPlan(
      { ...point(lane), y: scroller.getBoundingClientRect().bottom - 4 },
      {
        milliseconds: 300,
      },
    );
    expect(scroller.scrollTop).toBeGreaterThan(0);
  },
);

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
    .element(
      page.getByRole('status').filter({ hasText: 'Move requested: Plan to Doing, position 2' }),
    )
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
  await expect
    .element(page.getByRole('status').filter({ hasText: 'Move cancelled: Plan' }))
    .toHaveTextContent('Move cancelled: Plan');
});

it.each(['pointer', 'keyboard'])(
  'S4: %s can choose an insertion point from the move menu',
  async (input) => {
    const element = board();
    const requests = vi.fn<(event: Event) => void>();
    element.addEventListener('ki-card-move', requests);
    const trigger = page.getByRole('button', { name: 'Move to: Plan' });
    const choice = page.getByRole('button', { name: 'Doing, position 2' });
    if (input === 'keyboard') {
      await expect.element(trigger).toBeVisible();
      (trigger.element() as HTMLElement).focus();
      await userEvent.keyboard('[Enter]');
      await expect.element(choice).toBeVisible();
      const first = page.getByRole('button', { name: 'Doing, position 1' });
      if (trigger.element().matches(':focus')) await userEvent.keyboard('[Tab]');
      await expectFocused(first);
      await userEvent.keyboard('[Tab]');
      await expectFocused(choice);
      await userEvent.keyboard('[Enter]');
    } else {
      await trigger.click();
      await choice.click();
    }
    expect(requests).toHaveBeenCalledTimes(1);
    expect((requests.mock.calls[0]?.[0] as CustomEvent<unknown>).detail).toEqual(destination);
  },
);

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

it.each([false, true])(
  'S7: delayed host confirmation uses the requested insertion index (focus moved: %s)',
  async (moveFocus) => {
    fixture.innerHTML = '<input aria-label="Outside board"><ki-board label="Sprint"></ki-board>';
    const element = fixture.querySelector('ki-board');
    const outside = page.getByRole('textbox', { name: 'Outside board' });
    if (!element) throw new Error('Missing board');
    element.columns = [
      { id: 'todo', label: 'To do' },
      { id: 'doing', label: 'Doing' },
    ];
    const plan = { id: 'plan', title: 'Plan', column: 'todo' };
    const doing = [
      { id: 'build', title: 'Build', column: 'doing' },
      { id: 'test', title: 'Test', column: 'doing' },
    ];
    element.cards = [plan, ...doing];
    const requests = vi.fn<(event: Event) => void>();
    element.addEventListener('ki-card-move', requests);
    const grip = page.getByRole('button', { name: 'Move Plan' });
    await pickUp();
    await userEvent.keyboard(' ');
    expect(requests).toHaveBeenCalledTimes(1);
    const requested = (requests.mock.calls[0]?.[0] as CustomEvent<typeof destination>).detail;
    expect(requested).toEqual(destination);
    await expectFocused(grip);
    // Let the pre-confirmation render and animation frames finish.
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          resolve();
        });
      }),
    );
    if (moveFocus) (outside.element() as HTMLElement).focus();
    const confirmed = [...doing];
    confirmed.splice(requested.index, 0, { ...plan, column: requested.to });
    element.cards = confirmed;
    const order = () =>
      Array.from(
        element.shadowRoot?.querySelectorAll(
          'ki-board-column[column-id="doing"] > ki-board-card',
        ) ?? [],
        (card) => card.getAttribute('card-id'),
      );
    await expect.poll(order).toEqual(['build', 'plan', 'test']);
    await expectFocused(moveFocus ? outside : grip);
  },
);

it('S3: Escape scrolls the original grip back into view', async () => {
  const element = board();
  element.style.inlineSize = '240px';
  const grip = page.getByRole('button', { name: 'Move Plan' });
  await pickUp();
  const lanes = element.shadowRoot?.querySelector('[part="lanes"]');
  if (!lanes) throw new Error('Missing lanes');
  expect(lanes.scrollLeft).toBeGreaterThan(0);
  await userEvent.keyboard('[Escape]');
  const origin = grip.element().getBoundingClientRect();
  expect(origin.left).toBeGreaterThanOrEqual(lanes.getBoundingClientRect().left);
  await expectFocused(grip);
});

it('strengthens lane and card edges in more contrast', async () => {
  board();
  document.documentElement.setAttribute('data-ki-contrast', 'more');
  const lane = page.getByRole('region', { name: 'To do' });
  await expect.element(lane).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Move Plan' })).toBeVisible();
  const card = fixture.querySelector('#plan')?.shadowRoot?.querySelector('[part="card"]');
  if (!card) throw new Error('Missing Plan card');
  for (const surface of [lane.element(), card]) {
    const { borderBlockStartColor, backgroundColor } = getComputedStyle(surface);
    expect(paintContrast(borderBlockStartColor, backgroundColor)).toBeGreaterThanOrEqual(3);
  }
});
