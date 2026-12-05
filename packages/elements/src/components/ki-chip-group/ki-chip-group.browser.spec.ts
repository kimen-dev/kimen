// @spec:075-ki-chip
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, type Locator, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { connectChipGroupDemos, recipientsDemo, sortByDemo } from '../../examples/chip-group';

const styles = document.createElement('style');
const fixture = document.createElement('main');
fixture.id = 'chip-group-test';

const { ariaSnapshot } = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
};

beforeAll(() => {
  defineAllComponents();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  await parkPointer();
  fixture.replaceChildren();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

const recipients = recipientsDemo;

function reorderable(direction = 'ltr'): HTMLElement {
  fixture.innerHTML = `<ki-chip-group label="Team" reorderable dir="${direction}"><ki-chip value="design">Design</ki-chip><ki-chip value="eng">Engineering</ki-chip></ki-chip-group>`;
  const group = fixture.querySelector('ki-chip-group');
  if (!group) throw new Error('Missing reorderable chip group');
  return group;
}

function order(group: HTMLElement): (string | null)[] {
  return Array.from(group.children, (chip) => chip.getAttribute('value'));
}

function chipButton(value: string): HTMLButtonElement {
  const control = fixture
    .querySelector(`ki-chip[value="${value}"]`)
    ?.shadowRoot?.querySelector('button');
  if (!control) throw new Error(`Missing button for chip "${value}"`);
  return control;
}

function hasShadowFocus(control: HTMLButtonElement): boolean {
  const root = control.getRootNode();
  return root instanceof ShadowRoot && root.activeElement === control;
}

// toHaveFocus compares document.activeElement, which is the shadow host for a
// control inside a shadow root, so it never passes for the grip or the
// ki-input field. Follow the open shadow roots down to the focused control.
function activeElementDeep(root: Document | ShadowRoot = document): Element | null {
  const active = root.activeElement;
  return active?.shadowRoot?.activeElement ? activeElementDeep(active.shadowRoot) : active;
}

async function expectFocus(locator: Locator): Promise<void> {
  await expect.element(locator).toBeInTheDocument();
  await expect.poll(() => activeElementDeep()).toBe(locator.element());
}

// Playwright's exact text match compares the host's whole composed text, which
// includes the grip's hidden name and help, so the pill is grabbed through its
// host at the centre of its label: away from the leading grip.
function pillByLabel(chip: Element) {
  const label = chip.shadowRoot?.querySelector('[part="label"]');
  if (!label) throw new Error('Missing chip label');
  const host = chip.getBoundingClientRect();
  const text = label.getBoundingClientRect();
  return {
    pill: page.elementLocator(chip),
    sourcePosition: {
      x: text.left + text.width / 2 - host.left,
      y: text.top + text.height / 2 - host.top,
    },
  };
}

async function chipHandle(value: string) {
  const findHandle = () =>
    fixture
      .querySelector(`ki-chip[value="${value}"]`)
      ?.shadowRoot?.querySelector('[part~="drag-handle"]') ?? null;
  await expect.poll(findHandle).not.toBeNull();
  const handle = findHandle();
  if (!handle) throw new Error(`Missing drag handle for chip "${value}"`);
  return page.elementLocator(handle);
}

// The group stays narrower than the 414 px test viewport. A wider one makes
// Playwright scroll between the press and the drag, and Chromium then starts
// the drag from whichever chip has scrolled under the pressed point.
async function sortGroup(direction: 'ltr' | 'rtl' = 'ltr') {
  fixture.innerHTML = `<ki-chip-group dir="${direction}" label="Sort by" type="input" reorderable style="inline-size: 24rem">
    <ki-chip value="priority">Priority</ki-chip><ki-chip value="due">Due date</ki-chip><ki-chip value="owner">Owner</ki-chip>
  </ki-chip-group>`;
  const group = fixture.querySelector('ki-chip-group');
  await expect.element(page.getByRole('button', { name: 'Move Owner' })).toBeVisible();
  const layout = group?.shadowRoot?.querySelector('[part="group"]');
  const priority = group?.querySelector('ki-chip[value="priority"]');
  const due = group?.querySelector('ki-chip[value="due"]');
  const owner = group?.querySelector('ki-chip[value="owner"]');
  if (!group || !layout || !priority || !due || !owner) throw new Error('Missing sort group');
  const { left, top, right } = layout.getBoundingClientRect();
  const first = priority.getBoundingClientRect();
  const second = due.getBoundingClientRect();
  const last = owner.getBoundingClientRect();
  const gap = {
    x: (direction === 'rtl' ? first.left + second.right : first.right + second.left) / 2 - left,
    y: first.top + first.height / 2 - top,
  };
  const end = {
    x: (direction === 'rtl' ? last.left + left : last.right + right) / 2 - left,
    y: gap.y,
  };
  return { group, layout, priority, due, owner, gap, end };
}

it('S2 removes the picked value and focuses the next chip', async () => {
  fixture.innerHTML = recipients;
  const remove = vi.fn();
  fixture.querySelector('ki-chip-group')?.addEventListener('ki-remove', (event) => {
    remove((event as CustomEvent<{ value: string }>).detail);
  });
  await page.getByRole('button', { name: 'Remove Ana García' }).click();
  expect(remove).toHaveBeenCalledExactlyOnceWith({ value: 'ana' });
  expect(fixture.querySelector('ki-chip[value="ana"]')).toBeNull();
  await expect.poll(() => hasShadowFocus(chipButton('luis'))).toBe(true);
});

it.each(['Backspace', 'Delete'])(
  'S5 %s on the final recipient returns focus to the field',
  async (key) => {
    fixture.innerHTML = recipients;
    const removed = vi.fn();
    fixture.querySelector('ki-chip-group')?.addEventListener('ki-remove', removed);
    fixture.querySelector('ki-chip[value="ana"]')?.remove();
    expect(fixture.querySelector('ki-chip[value="ana"]')).toBeNull();
    expect(removed).not.toHaveBeenCalled();

    const remove = page.getByRole('button', { name: 'Remove Luis' });
    await expect.element(remove).toBeVisible();
    const button = chipButton('luis');
    button.focus();
    expect(hasShadowFocus(button)).toBe(true);
    await userEvent.keyboard(`{${key}}`);
    expect(removed).toHaveBeenCalledTimes(1);
    await expect.element(remove).not.toBeInTheDocument();
    await expectFocus(page.getByRole('textbox', { name: 'Add recipient' }));
  },
);

it.each([
  ['ltr', 'ArrowRight'],
  ['rtl', 'ArrowLeft'],
])(
  'S6 reorders via Alt+Arrow in %s, retains focus, and announces the update',
  async (direction, arrow) => {
    const group = reorderable(direction);
    const moved = vi.fn();
    group.addEventListener('ki-reorder', moved);
    const design = page.getByRole('button', { name: 'Design', exact: true });
    await expect.element(design).toBeVisible();
    const control = chipButton('design');
    control.focus();
    expect(hasShadowFocus(control)).toBe(true);
    await userEvent.keyboard(`{Alt>}{${arrow}}{/Alt}`);
    expect(order(group)).toEqual(['eng', 'design']);
    await expect.poll(() => hasShadowFocus(chipButton('design'))).toBe(true);
    const status = page.getByRole('status');
    await expect.element(status).toHaveAttribute('aria-live', 'polite');
    await expect.element(status).toHaveTextContent('Design moved to position 2 of 2.');
    expect(moved).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        detail: {
          value: 'design',
          fromIndex: 0,
          toIndex: 1,
        },
      }),
    );
    await userEvent.keyboard(`{Alt>}{${arrow}}{/Alt}`);
    expect(moved).toHaveBeenCalledTimes(1);
  },
);

it('S7 drags the handle to reorder the reading order', async () => {
  const group = reorderable();
  const design = await chipHandle('design');
  const engineering = await chipHandle('eng');
  await engineering.dropTo(design);
  expect(order(group)).toEqual(['eng', 'design']);
});

it('S8 exposes a labelled toggle group and a list with a named remove button', async () => {
  fixture.innerHTML =
    '<ki-chip-group label="Team"><ki-chip selected>Design</ki-chip></ki-chip-group>' + recipients;
  // The DOM finder cannot descend from a shadow container through its slot.
  // Read the rendered accessibility tree to verify ownership as well as names.
  const snapshot = () => ariaSnapshot('#chip-group-test');
  await expect.poll(snapshot).toMatch(/^( *)- group "Team":\n\1 +- button "Design" \[pressed\]$/mu);
  await expect
    .poll(snapshot)
    .toMatch(
      /^( *)- list "Recipients":\n(\1 +)- listitem:\n\2 +- text: Ana García\n\2 +- button "Remove Ana García"$/mu,
    );
  await expectAccessible(fixture);
});

it('S12 picks and places chips through their handles without activating the filter', async () => {
  const group = reorderable();
  const activated = vi.fn();
  group.addEventListener('ki-change', activated);
  const engineering = await chipHandle('eng');
  const design = await chipHandle('design');
  await engineering.click();
  await design.click();
  expect(order(group)).toEqual(['eng', 'design']);
  expect(activated).not.toHaveBeenCalled();
});

it('S13 honors cancellation of a remove event', async () => {
  fixture.innerHTML = recipients;
  const cancel = vi.fn((event: Event) => {
    event.preventDefault();
  });
  fixture.querySelector('ki-chip-group')?.addEventListener('ki-remove', cancel);
  const remove = page.getByRole('button', { name: 'Remove Ana García' });
  await expect.element(remove).toBeVisible();
  const button = chipButton('ana');
  button.focus();
  expect(hasShadowFocus(button)).toBe(true);
  await userEvent.keyboard('{Enter}');
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(fixture.querySelector('ki-chip[value="ana"]')).not.toBeNull();
  expect(hasShadowFocus(button)).toBe(true);
});

it.each(['ltr', 'rtl'] as const)(
  'S14 drags a pill into a gap between chips in %s',
  async (direction) => {
    const { group, layout, owner, gap } = await sortGroup(direction);
    const { pill, sourcePosition } = pillByLabel(owner);
    await pill.dropTo(page.elementLocator(layout), { sourcePosition, targetPosition: gap });
    expect(order(group)).toEqual(['priority', 'owner', 'due']);
  },
);

it('S15 drops a pill in the trailing space and reports its final index', async () => {
  const { group, layout, priority, end } = await sortGroup();
  const moved = vi.fn();
  group.addEventListener('ki-reorder', moved);
  const { pill, sourcePosition } = pillByLabel(priority);
  await pill.dropTo(page.elementLocator(layout), { sourcePosition, targetPosition: end });
  expect(order(group)).toEqual(['due', 'owner', 'priority']);
  expect(moved).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ detail: { value: 'priority', fromIndex: 0, toIndex: 2 } }),
  );
});

it('S16 shows an insertion marker during the drag and clears it on release', async () => {
  const { due, owner, layout, gap } = await sortGroup();
  const pill = owner.shadowRoot?.querySelector('[part="chip"]');
  if (!pill) throw new Error('Missing pill');
  const dataTransfer = new DataTransfer();
  const setDragImage = vi.spyOn(dataTransfer, 'setDragImage');
  const { left, top } = layout.getBoundingClientRect();
  const options = {
    bubbles: true,
    composed: true,
    cancelable: true,
    dataTransfer,
    clientX: left + gap.x,
    clientY: top + gap.y,
  };
  const markerWidth = () => Number.parseFloat(getComputedStyle(due, '::before').inlineSize);

  pill.dispatchEvent(new DragEvent('dragstart', options));
  expect(setDragImage).toHaveBeenCalledWith(owner, expect.any(Number), expect.any(Number));
  layout.dispatchEvent(new DragEvent('dragover', options));
  expect(markerWidth()).toBeGreaterThan(0);
  layout.dispatchEvent(new DragEvent('drop', options));
  expect(markerWidth() > 0).toBe(false);
});

it('S17 names the leading grip and shows reordering help on focus', async () => {
  const { priority } = await sortGroup();
  const grip = page.getByRole('button', { name: 'Move Priority' });
  await expect.element(grip).toBeVisible();
  const handle = priority.shadowRoot?.querySelector<HTMLButtonElement>('[part="drag-handle"]');
  const pill = priority.shadowRoot?.querySelector('[part="chip"]');
  if (!handle || !pill) throw new Error('Missing pill or grip');
  const pillBounds = pill.getBoundingClientRect();
  const gripBounds = handle.getBoundingClientRect();
  expect(gripBounds.left).toBeGreaterThanOrEqual(pillBounds.left);
  expect(gripBounds.right).toBeLessThan(pillBounds.left + pillBounds.width / 2);

  handle.focus();
  await expectFocus(grip);
  const help = 'Use Alt+Left or Alt+Right, or press this grip and then another to move the chip.';
  await expect.element(grip).toHaveAccessibleDescription(help);
  await expect.element(page.getByRole('tooltip')).toHaveTextContent(help);
});

it('adds a removable recipient on Enter and clears and refocuses the field', async () => {
  fixture.innerHTML = recipientsDemo;
  connectChipGroupDemos(fixture);
  await page.getByRole('button', { name: 'Remove Ana García' }).click();
  await page.getByRole('button', { name: 'Remove Luis' }).click();
  const input = page.getByRole('textbox', { name: 'Add recipient' });
  await input.fill('Mara');
  await userEvent.keyboard('{Enter}');
  await expect.element(input).toHaveValue('');
  await page.getByRole('button', { name: 'Remove Mara' }).click();
  await expectFocus(input);
});

it('updates the sort summary from the new chip order', async () => {
  fixture.innerHTML = sortByDemo;
  connectChipGroupDemos(fixture);
  const grip = page.getByRole('button', { name: 'Move Priority' });
  await expect.element(grip).toBeVisible();
  grip.element().focus();
  await expectFocus(grip);
  await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
  await expect
    .element(page.getByText('Sorted by Due date, then Priority, then Owner.', { exact: true }))
    .toBeVisible();
});
