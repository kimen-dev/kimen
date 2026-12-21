import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:128-ki-fab-menu
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import {
  expectFabHoverPaint,
  expectFabKeyboardPress,
  expectFabStates,
} from '../../../browser-tests/fab-state';
import { defineCustomElement as defineItem } from '../../../dist/components/ki-fab-menu-item.js';
import { defineCustomElement as defineMenu } from '../../../dist/components/ki-fab-menu.js';
import { expectFocused } from '../../../browser-tests/release-focus';
import { renderStory } from '../../../browser-tests/render-story';
import doc from './docs/site.mdx?raw';
import storyMeta, { Playground } from './ki-fab-menu.stories';

const styles = document.createElement('style');
const fixture = document.createElement('main');
fixture.id = 'fab-menu-fixture';
const browser = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateForcedColors: (mode: 'active' | null) => Promise<void>;
  emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
};
const create = page.getByRole('button', { name: 'Create', exact: true });
const close = page.getByRole('button', { name: 'Close menu', exact: true });
const menu = page.getByRole('menu', { name: 'Create', exact: true });
const message = page.getByRole('menuitem', { name: 'New message', exact: true });
const eventItem = page.getByRole('menuitem', { name: 'New event', exact: true });
const actions =
  '<ki-fab-menu-item value="message">New message</ki-fab-menu-item>' +
  '<ki-fab-menu-item href="#new-event">New event</ki-fab-menu-item>';

beforeAll(() => {
  defineItem();
  defineMenu();
  styles.textContent = tokensCss + material3Css;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  delete fixture.dataset.kiTheme;
  fixture.removeAttribute('style');
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

it.each(['docs demo', 'Playground story'])('navigates to the event in the %s', async (demo) => {
  if (demo === 'docs demo') {
    const markup = /<Demo code=\{`([\s\S]+?)`\}/u.exec(doc)?.[1];
    if (!markup) throw new Error('Missing live FAB menu example');
    fixture.innerHTML = markup;
  } else {
    renderStory(fixture, Playground, storyMeta.args);
  }
  try {
    await create.click();
    await eventItem.click();
    await expect.poll(() => location.hash).toBe('#event');
    await expect.element(fixture.querySelector<HTMLElement>('#event')).toBeVisible();
    await expect.element(create).toHaveAttribute('aria-expanded', 'false');
  } finally {
    history.replaceState(null, '', location.pathname + location.search);
  }
});

function mount(attributes = '', items = actions): HTMLElement {
  fixture.innerHTML =
    '<button type="button" tabindex="0">First</button>' +
    `<ki-fab-menu label="Create" position="fixed" ${attributes}>${items}</ki-fab-menu>` +
    '<button type="button" tabindex="0">Last</button><span id="new-event"></span>';
  const host = fixture.querySelector<HTMLElement>('ki-fab-menu');
  if (!host) throw new Error('Missing FAB menu');
  return host;
}

function part(host: HTMLElement, name: string): HTMLElement {
  const element = host.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (!element) throw new Error(`Missing part "${name}"`);
  return element;
}

function control(index: number): HTMLElement {
  const item = fixture.querySelectorAll<HTMLElement>('ki-fab-menu-item')[index];
  if (!item) throw new Error('Missing FAB menu item');
  return part(item, 'control');
}

async function expectClosedMenu(host: HTMLElement, itemIndex: number): Promise<void> {
  await expect.element(part(host, 'menu')).toHaveAttribute('hidden');
  // The slotted controls stay connected. Check layout and the real AX tree.
  await expect.poll(() => control(itemIndex).getClientRects().length).toBe(0);
  const snapshot = await browser.ariaSnapshot('ki-fab-menu');
  expect(snapshot).not.toMatch(/^\s*-\s+menu(?:item)?\b/m);
}

it('S1: stacks actions above the FAB and uses a close control while open', async () => {
  const host = mount();
  const opened = vi.fn();
  const closed = vi.fn();
  host.addEventListener('ki-open', opened);
  host.addEventListener('ki-close', closed);
  await expect.element(create).toHaveAttribute('aria-expanded', 'false');
  await expectClosedMenu(host, 0);

  await create.click();

  await expect.element(close).toBeVisible();
  await expect.element(message).toBeVisible();
  await expect.element(eventItem).toBeVisible();
  expect(control(0).getBoundingClientRect().bottom).toBeLessThan(
    control(1).getBoundingClientRect().top,
  );
  expect(control(1).getBoundingClientRect().bottom).toBeLessThan(
    part(host, 'trigger').getBoundingClientRect().top,
  );
  await expect.poll(() => control(0).matches(':focus')).toBe(true);
  expect(opened).toHaveBeenCalledTimes(1);

  await close.click();
  await expect.element(create).toHaveAttribute('aria-expanded', 'false');
  await expectClosedMenu(host, 0);
  expect(closed).toHaveBeenCalledTimes(1);
});

it('S1 S33: entry focus precedes ki-open and a listener can move it elsewhere', async () => {
  const host = mount();
  const outside = fixture.querySelector('button');
  const opened = vi.fn(() => {
    expect(control(0).matches(':focus')).toBe(true);
    outside?.focus();
  });
  host.addEventListener('ki-open', opened);

  await create.click();
  await expect.poll(() => opened.mock.calls.length).toBe(1);
  await expectClosedMenu(host, 0);
  expect(document.activeElement).toBe(outside);
});

it('S2: selecting a command emits its value, closes and restores focus', async () => {
  const host = mount();
  const selected = vi.fn();
  const closed = vi.fn();
  fixture.addEventListener('ki-select', selected, { once: true });
  host.addEventListener('ki-close', closed);
  await create.click();
  await message.click();
  await expect.element(create).toBeVisible();

  expect(selected).toHaveBeenCalledTimes(1);
  expect(selected.mock.calls[0]?.[0]).toHaveProperty('detail', { value: 'message' });
  expect(closed).toHaveBeenCalledTimes(1);
  expect(part(host, 'trigger').matches(':focus')).toBe(true);
});

it('S2: a command can bind its own action while the parent reports one selection', async () => {
  const host = mount();
  const itemAction = vi.fn((event: Event) => {
    event.stopPropagation();
  });
  const menuAction = vi.fn();
  const item = host.querySelector('ki-fab-menu-item');
  item?.addEventListener('ki-select', itemAction);
  host.addEventListener('ki-select', menuAction);
  await create.click();

  await message.click();

  await expect.element(create).toBeVisible();
  expect(itemAction).toHaveBeenCalledTimes(1);
  expect(itemAction.mock.calls[0]?.[0]).toHaveProperty('detail', { value: 'message' });
  expect(menuAction).toHaveBeenCalledTimes(1);
  expect(menuAction.mock.calls[0]?.[0]).toHaveProperty('target', host);
});

it('S3: clicking the scrim dismisses the menu and restores focus', async () => {
  const host = mount();
  await create.click();
  await expect.element(menu).toBeVisible();
  await userEvent.click(part(host, 'scrim'));
  await expect.element(create).toBeVisible();
  expect(part(host, 'trigger').matches(':focus')).toBe(true);
});

it('S3: omitting the scrim keeps the open menu available', async () => {
  const host = mount('scrim="false"');
  await create.click();
  await expect.element(menu).toBeVisible();
  expect(host.shadowRoot?.querySelector('[part="scrim"]')).toBeNull();
});

it('S4: limits the stack and keyboard range to six visible direct items', async () => {
  const items = Array.from(
    { length: 7 },
    (_, index) => `<ki-fab-menu-item>Action ${String(index + 1)}</ki-fab-menu-item>`,
  ).join('');
  mount('', '<ki-fab-menu-item hidden>Hidden</ki-fab-menu-item>' + items);
  await create.click();

  await expect.element(page.getByRole('menuitem', { name: 'Action 6' })).toBeVisible();
  await expect.element(page.getByRole('menuitem', { name: 'Action 7' })).not.toBeInTheDocument();
  expect(page.getByRole('menuitem').all()).toHaveLength(6);
  await userEvent.keyboard('{End}');
  await expect.poll(() => control(6).matches(':focus')).toBe(true);
});

it('S5: enables the trigger when a second action becomes available', async () => {
  const host = mount('', '<ki-fab-menu-item>New message</ki-fab-menu-item>');
  await expect.element(create).toBeDisabled();
  const trigger = part(host, 'trigger');
  const disabled = getComputedStyle(trigger);
  const disabledFill = disabled.backgroundColor;
  const disabledInk = disabled.color;
  expect(disabled.boxShadow).toContain('rgba(0, 0, 0, 0)');
  await expectClosedMenu(host, 0);

  host.insertAdjacentHTML('beforeend', '<ki-fab-menu-item>New event</ki-fab-menu-item>');
  await expect.element(create).toBeEnabled();
  expect(getComputedStyle(trigger).backgroundColor).not.toBe(disabledFill);
  expect(getComputedStyle(trigger).color).not.toBe(disabledInk);
  await create.click();
  await expect.element(eventItem).toBeVisible();

  host.querySelector('ki-fab-menu-item')?.setAttribute('hidden', '');
  await expect.element(create).toBeDisabled();
  await expectClosedMenu(host, 1);
});

it.each([
  ['Enter', '{Enter}', 0],
  ['Space', ' ', 0],
  ['ArrowDown', '{ArrowDown}', 0],
  ['ArrowUp', '{ArrowUp}', 1],
] as const)('S6: %s opens and focuses the expected action', async (_name, key, index) => {
  const host = mount();
  await expect.element(create).toBeVisible();
  part(host, 'trigger').focus();

  await userEvent.keyboard(key);

  await expect.element(menu).toBeVisible();
  await expect.poll(() => control(index).matches(':focus')).toBe(true);
});

it.each([
  [0, 'ArrowDown', 1],
  [1, 'ArrowDown', 0],
  [0, 'ArrowUp', 1],
  [1, 'Home', 0],
  [0, 'End', 1],
] as const)('S7: from action %d, %s focuses action %d', async (start, key, next) => {
  mount();
  await create.click();
  await expect.element(eventItem).toBeVisible();
  control(start).focus();

  await userEvent.keyboard(`{${key}}`);

  await expect.poll(() => control(next).matches(':focus')).toBe(true);
});

it('S8: Escape closes the menu and restores focus', async () => {
  const host = mount();
  await create.click();
  await expect.element(message).toBeVisible();
  await userEvent.keyboard('{Escape}');

  await expect.element(create).toBeVisible();
  expect(part(host, 'trigger').matches(':focus')).toBe(true);
});

it.each([
  ['{Tab}', 'Last'],
  ['{Shift>}{Tab}{/Shift}', 'First'],
] as const)('S9: %s closes the menu and moves focus to %s', async (key, name) => {
  mount();
  await create.click();
  await expect.element(message).toBeVisible();

  await userEvent.keyboard(key);

  await expect.element(create).toBeVisible();
  await expectFocused(page.getByRole('button', { name }));
});

it.each(['{Enter}', ' '])(
  'S10: %s activates the native destination and reports its label',
  async (key) => {
    const host = mount();
    const selected = vi.fn();
    host.addEventListener('ki-select', selected);
    const initialUrl = location.href;
    await create.click();
    await expect.element(eventItem).toBeVisible();
    control(1).focus();

    try {
      await userEvent.keyboard(key);
      await expect.poll(() => location.hash).toBe('#new-event');
      await expect.element(create).toBeVisible();
      expect(selected).toHaveBeenCalledTimes(1);
      expect(selected.mock.calls[0]?.[0]).toHaveProperty('detail', { value: 'New event' });
    } finally {
      history.replaceState(history.state, '', initialUrl);
    }
  },
);

it('S11: exposes the trigger relationship and menu ownership in the accessibility tree', async () => {
  const host = mount();
  await expect.element(create).toHaveAttribute('aria-haspopup', 'menu');
  await expect.element(create).toHaveAttribute('aria-expanded', 'false');
  await expect.element(create).not.toHaveAttribute('aria-controls');
  await create.click();

  await expect.element(close).toHaveAttribute('aria-expanded', 'true');
  await expect.element(close).toHaveAttribute('aria-controls', part(host, 'menu').id);
  await expect.element(close).not.toHaveAttribute('aria-haspopup');
  await expect.element(message).toBeVisible();
  await expect.element(eventItem).toBeVisible();
  expect(control(0).tagName).toBe('BUTTON');
  expect(control(1).tagName).toBe('A');
  const snapshot = await browser.ariaSnapshot('ki-fab-menu');
  expect(snapshot).toMatch(
    /menu "Create":\s*\n\s*- menuitem "New message"[^\n]*\n\s*- menuitem "New event"/,
  );
  await expectAccessible(fixture);
});

it('S12: the close button uses the primary FAB colors and the item uses its own tokens', async () => {
  fixture.style.setProperty('--ki-fab-primary-bg', '#123456');
  fixture.style.setProperty('--ki-fab-primary-fg', '#ffffff');
  fixture.style.setProperty('--ki-fab-menu-item-bg', '#f2e4cf');
  fixture.style.setProperty('--ki-fab-menu-item-fg', '#342100');
  const host = mount('variant="surface"');
  await expect.element(create).toBeVisible();
  const trigger = part(host, 'trigger');

  expect(getComputedStyle(trigger).backgroundColor).not.toBe('rgb(18, 52, 86)');
  await create.click();
  await expect.element(message).toBeVisible();
  // The open menu's scrim covers parkPointer()'s probe, which then leaves the
  // pointer on the trigger, now painted in its hover state. Rest it on the
  // scrim, away from the trigger and the items.
  await userEvent.hover(part(host, 'scrim'));
  await expect.poll(() => trigger.matches(':hover')).toBe(false);

  await expect.poll(() => getComputedStyle(trigger).backgroundColor).toBe('rgb(18, 52, 86)');
  expect(getComputedStyle(trigger).color).toBe('rgb(255, 255, 255)');
  expect(getComputedStyle(control(0)).backgroundColor).toBe('rgb(242, 228, 207)');
  expect(getComputedStyle(control(0)).color).toBe('rgb(52, 33, 0)');
});

/** A token's computed fill, read from a probe under the fixture. */
function resolvedFill(token: string): string {
  const probe = document.createElement('span');
  probe.style.backgroundColor = `var(${token})`;
  fixture.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}

// Design-system review 2026-11-20, item 4: in onmars the accent is spent on
// selection, links and focus, so the menu's FAB is the primary ink and its
// actions a raised surface with a hairline, never the selection tint.
it('S12: the closed default trigger reads its own pair, the primary FAB ink in onmars', async () => {
  const host = mount();
  await expect.element(create).toBeVisible();
  const trigger = part(host, 'trigger');
  const selection = resolvedFill('--ki-surface-primary-low-em');

  expect(getComputedStyle(trigger).backgroundColor).toBe(resolvedFill('--ki-fab-primary-bg'));
  expect(getComputedStyle(trigger).backgroundColor).not.toBe(selection);
  await create.click();
  await expect.element(message).toBeVisible();
  expect(getComputedStyle(control(0)).backgroundColor).not.toBe(selection);
  expect(getComputedStyle(control(0)).borderTopWidth).toBe('1px');
});

it('S13: fixed placement aligns the actions and trigger at the left in RTL', async () => {
  fixture.dir = 'rtl';
  const host = mount();
  await create.click();
  await expect.element(message).toBeVisible();
  await expect
    .poll(() => {
      const fab = part(host, 'trigger').getBoundingClientRect();
      return Math.abs(control(0).getBoundingClientRect().left - fab.left);
    })
    .toBeLessThan(0.5);
  expect(part(host, 'trigger').getBoundingClientRect().left).toBeLessThan(56);
});

it('S14: forced colors preserve the control edges and keyboard focus', async (test) => {
  try {
    await browser.emulateForcedColors('active');
    if (!matchMedia('(forced-colors: active)').matches) {
      if (navigator.userAgent.includes('Chrome/'))
        throw new Error('Chromium did not emulate forced colors');
      markBrowserNotApplicable(test, 'forced-colors-query');
    }
    const host = mount();
    await expect.element(create).toBeVisible();
    fixture.querySelector('button')?.focus();
    await userEvent.keyboard('{Tab}');
    const trigger = part(host, 'trigger');
    await expect.poll(() => trigger.matches(':focus-visible')).toBe(true);
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(message).toBeVisible();

    expect(parseFloat(getComputedStyle(trigger).borderInlineStartWidth)).toBeGreaterThan(0);
    expect(parseFloat(getComputedStyle(control(0)).borderInlineStartWidth)).toBeGreaterThan(0);
    await expect.poll(() => control(0).matches(':focus-visible')).toBe(true);
    expect(parseFloat(getComputedStyle(control(0)).outlineWidth)).toBeGreaterThan(0);
  } finally {
    await browser.emulateForcedColors(null);
  }
});

it('S15: reduced motion renders the open stack without animations', async () => {
  try {
    await browser.emulateReducedMotion('reduce');
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    const host = mount();
    await create.click();
    await expect.element(message).toBeVisible();
    expect(part(host, 'menu').getAnimations({ subtree: true })).toHaveLength(0);
    expect(control(0).getAnimations({ subtree: true })).toHaveLength(0);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it.each([
  ['onmars', 48, '12px', 40, '10px', '600'],
  ['material3', 56, '16px', 56, '9999px', null],
] as const)(
  'S20: the %s trigger and actions keep their theme geometry',
  async (theme, triggerHeight, triggerRadius, actionHeight, actionRadius, weight) => {
    fixture.dataset.kiTheme = theme;
    const host = mount('open scrim="false"');
    await expect.element(message).toBeVisible();
    const trigger = part(host, 'trigger');
    const action = control(0);
    expect(trigger.offsetHeight).toBe(triggerHeight);
    expect(getComputedStyle(trigger).borderStartStartRadius).toBe(triggerRadius);
    expect(action.offsetHeight).toBe(actionHeight);
    const actionStyle = getComputedStyle(action);
    expect(actionStyle.borderStartStartRadius).toBe(actionRadius);
    if (weight !== null) expect(actionStyle.fontWeight).toBe(weight);
  },
);

it.each(['onmars', 'material3'] as const)(
  'S18: the %s trigger responds to hover and press',
  async (theme) => {
    fixture.dataset.kiTheme = theme;
    const host = mount();
    await expect.element(create).toBeEnabled();
    await expectFabStates(part(host, 'trigger'), '--ki-fab-menu-trigger', 'no-preference');
  },
);

it.each([
  ['', '--ki-fab-menu-trigger'],
  ['variant="primary"', '--ki-fab-primary'],
  ['variant="surface"', '--ki-fab-surface'],
  ['variant="surface" open scrim="false"', '--ki-fab-primary'],
])('S21: the trigger reads its current state palette (%s)', async (attributes, stem) => {
  const host = mount(attributes);
  await expect.element(attributes.includes('open') ? close : create).toBeEnabled();
  await expectFabStates(part(host, 'trigger'), stem, 'reduce', { override: true });
});

it('S18: the default onmars trigger borrows primary hover fill and raises from e2 to e3', async () => {
  const host = mount();
  await expect.element(create).toBeEnabled();
  await expectFabHoverPaint(part(host, 'trigger'), '--ki-button-primary-neutral-hover-bg', 'e3');
});

it('S23: an onmars menu action keeps its e2 shadow and uses neutral secondary hover fill', async () => {
  mount('open scrim="false"');
  await expect.element(message).toBeVisible();
  await expectFabHoverPaint(control(0), '--ki-button-secondary-neutral-hover-bg', 'e2');
});

it.each(['reduce', 'no-preference'] as const)(
  'S24: a focused trigger gives feedback before Space opens the menu (motion %s)',
  async (motion) => {
    const host = mount();
    await expect.element(create).toBeEnabled();
    await expectFabKeyboardPress(part(host, 'trigger'), '--ki-fab-menu-trigger', motion);
    await expect.element(message).toBeVisible();
  },
);

it.each(['reduce', 'no-preference'] as const)(
  'S24: a focused command gives feedback before Space selects it (motion %s)',
  async (motion) => {
    const host = mount('open scrim="false"');
    await expect.element(message).toBeVisible();
    const selects = vi.fn();
    host.addEventListener('ki-select', selects);
    await expectFabKeyboardPress(control(0), '--ki-fab-menu-item', motion);
    expect(selects).toHaveBeenCalledTimes(1);
  },
);

it('S30: a menu expanded in markup preserves the current focus', async () => {
  fixture.innerHTML = '<input aria-label="Page search">';
  const search = fixture.querySelector('input');
  search?.focus();
  fixture.insertAdjacentHTML(
    'beforeend',
    `<ki-fab-menu label="Create" open scrim="false">${actions}</ki-fab-menu>`,
  );

  await expect.element(message).toBeVisible();
  await new Promise<number>((resolve) => requestAnimationFrame(resolve));
  expect(document.activeElement).toBe(search);
});

it('S31: opening a loaded FAB menu from application code focuses its first action', async () => {
  const host = mount();
  await expect.element(create).toBeVisible();
  (create.element() as HTMLElement).focus();
  (host as HTMLKiFabMenuElement).open = true;
  await expect.poll(() => message.query()?.matches(':focus')).toBe(true);
});

it('S31: an application open delivers entry focus when the menu is revealed', async () => {
  const host = mount() as HTMLKiFabMenuElement;
  await expect.element(create).toHaveAttribute('aria-expanded', 'false');
  await expectClosedMenu(host, 0);
  const container = document.createElement('div');
  host.before(container);
  container.append(host);
  const panel = part(host, 'menu');
  const action = control(0);
  const outside = fixture.querySelector('button');
  const visited = vi.fn();
  const opened = vi.fn(() => {
    expect(action.matches(':focus')).toBe(true);
  });
  action.addEventListener('focus', visited);
  host.addEventListener('ki-open', opened);
  outside?.focus();
  container.hidden = true;
  host.open = true;

  // Reveal the container a frame after the menu has rendered its open state.
  await expect.element(panel).not.toHaveAttribute('hidden');
  expect(document.activeElement).toBe(outside);
  expect(visited).not.toHaveBeenCalled();
  expect(opened).not.toHaveBeenCalled();
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      container.hidden = false;
      resolve();
    });
  });
  await expect.poll(() => action.matches(':focus')).toBe(true);
  expect(visited).toHaveBeenCalledOnce();
  expect(opened).toHaveBeenCalledOnce();
});

it.each(['ltr', 'rtl'])(
  'S13 keeps an inline stack against its opener as the layout moves in %s',
  async (direction) => {
    const host = mount();
    host.setAttribute('position', 'static');
    fixture.dir = direction;
    host.style.marginBlockStart = '180px';
    host.style.marginInlineStart = '200px';
    await create.click();
    await expect.element(close).toBeVisible();
    const opener = close.element();
    const item = control(0);
    const logicalEnd = (rect: DOMRect) => (direction === 'rtl' ? rect.left : rect.right);
    const aligned = () => {
      const trigger = opener.getBoundingClientRect();
      const stack = item.getBoundingClientRect();
      return stack.bottom <= trigger.top && Math.abs(logicalEnd(stack) - logicalEnd(trigger)) < 1;
    };

    await expect.poll(aligned).toBe(true);
    const oldTop = opener.getBoundingClientRect().top;
    host.style.marginBlockStart = '250px';
    host.style.marginInlineStart = '260px';
    await expect.poll(() => opener.getBoundingClientRect().top).toBeGreaterThan(oldTop);
    await expect.poll(aligned).toBe(true);
  },
);
