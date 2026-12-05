// @spec:080-ki-popover
import { browserCheckApplies } from '../../../browser-tests/suite-applicability';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineButton } from '../../../dist/components/ki-button.js';
import { defineCustomElement as definePopover } from '../../../dist/components/ki-popover.js';

import { defineCustomElement as defineOverlay0 } from '../../../dist/components/ki-notification-center.js';

const style = document.createElement('style');
const fixture = document.createElement('main');
const browserCommands = commands as unknown as {
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};
const search = '<label>Search <input name="search" value="status:open"></label>';

beforeAll(() => {
  defineOverlay0();
  defineButton();
  definePopover();
  style.textContent = tokensCss;
  fixture.style.cssText = 'background: var(--ki-surface-s0); padding: 48px;';
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  fixture.removeAttribute('data-ki-density');
  document.documentElement.style.removeProperty('--ki-surface-raised');
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

async function mount(content = 'Open incidents', attributes = '', triggerLabel = 'Filters') {
  fixture.innerHTML = `
    <ki-button id="filters" type="button" variant="secondary">${triggerLabel}</ki-button>
    <ki-popover data-testid="test-popover" for="filters" label="Incident filters" ${attributes}>${content}</ki-popover>
    <button type="button" tabindex="0">Next</button>
  `;
  const popover = required(fixture, 'ki-popover') as HTMLElement & { open: boolean };
  const trigger = page.getByRole('button', { name: triggerLabel });
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  return { popover, trigger };
}

function dialog() {
  return page.getByRole('dialog', { name: 'Incident filters' });
}

function required(root: ParentNode, selector: string): HTMLElement {
  const node = root.querySelector(selector);
  if (!(node instanceof HTMLElement)) throw new Error(`Missing fixture element: ${selector}`);
  return node;
}

function part(name: string): HTMLElement {
  const root = required(fixture, 'ki-popover').shadowRoot;
  if (!root) throw new Error('The popover has no shadow root');
  return required(root, `[part="${name}"]`);
}

function surface() {
  return part('surface');
}

async function expectTriggerFocused(button: Element): Promise<void> {
  const root = button.getRootNode();
  if (!(root instanceof ShadowRoot)) throw new Error('The trigger is not the native shadow button');
  // The document reports ki-button while focus is delegated to its native button.
  await expect.poll(() => root.activeElement === button).toBe(true);
}

it('S1 opens beside its trigger, expands it, and reports one open', async () => {
  const { popover, trigger } = await mount();
  const opened = vi.fn();
  popover.addEventListener('ki-open', opened);

  await trigger.click();

  await expect.element(dialog()).toBeVisible();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(popover.open).toBe(true);
  const panel = surface();
  const anchor = required(fixture, '#filters');
  const gap = Number.parseFloat(getComputedStyle(panel).scrollMarginBlockStart);
  expect(gap).toBeGreaterThan(0);
  await expect
    .poll(() => panel.getBoundingClientRect().top - anchor.getBoundingClientRect().bottom)
    .toBeCloseTo(gap, 0);
  expect(opened).toHaveBeenCalledTimes(1);
});

it('S2 dismisses on an outside click', async () => {
  const { popover, trigger } = await mount(search);
  const closed = vi.fn();
  popover.addEventListener('ki-close', closed);
  await trigger.click();
  const next = page.getByRole('button', { name: 'Next' });

  await next.click();

  await expect.element(surface()).not.toBeVisible();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(popover.open).toBe(false);
  expect(closed).toHaveBeenCalledTimes(1);
});

it('S3 Enter moves focus into the visible filters and typing reaches Search', async () => {
  const { trigger } = await mount(search);
  const field = page.getByRole('textbox', { name: 'Search' });
  await expect.element(surface()).not.toBeVisible();
  trigger.element().focus();

  await userEvent.keyboard('{Enter}');

  await expect.element(dialog()).toBeVisible();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect.element(field).toHaveFocus();
  await userEvent.keyboard('{End}x');
  await expect.element(field).toHaveValue('status:openx');
});

it('S4 Escape closes keyboard-opened filters and returns focus to their trigger', async () => {
  const { popover, trigger } = await mount(search);
  const closed = vi.fn();
  popover.addEventListener('ki-close', closed);
  trigger.element().focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(page.getByRole('textbox', { name: 'Search' })).toHaveFocus();

  await userEvent.keyboard('{Escape}');

  await expect.element(surface()).not.toBeVisible();
  await expectTriggerFocused(trigger.element());
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(popover.open).toBe(false);
  expect(closed).toHaveBeenCalledTimes(1);
});

it('S4 Escape restores trigger focus even after application-driven opening', async () => {
  const { popover, trigger } = await mount(search);
  popover.open = true;
  await expect.element(page.getByRole('textbox', { name: 'Search' })).toHaveFocus();

  await userEvent.keyboard('{Escape}');

  await expect.element(surface()).not.toBeVisible();
  await expectTriggerFocused(trigger.element());
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('S5 Tab reaches the next control on the page', async () => {
  const { trigger } = await mount(search);
  await trigger.click();
  await expect.element(page.getByRole('textbox', { name: 'Search' })).toHaveFocus();

  await userEvent.keyboard('{Tab}');

  await expect.element(page.getByRole('button', { name: 'Next' })).toHaveFocus();
});

it('S6 exposes the named non-modal dialog and passes axe', async () => {
  const { trigger } = await mount(search);
  await trigger.click();

  await expect.element(dialog()).toBeVisible();
  await expect.element(dialog()).not.toHaveAttribute('aria-modal', 'true');
  await expect.element(trigger).toHaveAttribute('aria-haspopup', 'dialog');
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  const host = required(fixture, '#filters');
  expect(host.hasAttribute('aria-expanded')).toBe(false);
  expect(host.hasAttribute('aria-haspopup')).toBe(false);
  await expectAccessible(fixture);
});

it('S7 Space announces the toggletip in the existing status region and retains focus', async () => {
  const text = 'Logs are kept for 30 days.';
  const { trigger } = await mount(text, 'kind="toggletip"', 'About retention');
  const status = page.getByTestId('test-popover').getByRole('status');
  const liveRegion = status.element();
  await expect.poll(() => status.element().textContent.trim()).toBe('');
  trigger.element().focus();

  await userEvent.keyboard(' ');

  await expect.element(surface()).toBeVisible();
  await expect.element(status).toHaveTextContent(text);
  expect(status.element()).toBe(liveRegion);
  await expectTriggerFocused(trigger.element());
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
});

it('S8 flips above a bottom-edge trigger and keeps the arrow on the facing edge', async () => {
  const { trigger } = await mount();
  const anchor = required(fixture, '#filters');
  anchor.style.cssText = 'position: fixed; inset-block-end: 0; inset-inline-start: 48px;';
  await trigger.click();

  await expect.element(dialog()).toBeVisible();
  expect(surface().getBoundingClientRect().bottom).toBeLessThan(anchor.getBoundingClientRect().top);
  const arrow = part('arrow');
  expect(arrow.getBoundingClientRect().bottom).toBeGreaterThan(
    surface().getBoundingClientRect().bottom,
  );
});

it('S8 flips an open popover when its anchor moves without resizing', async () => {
  const { trigger } = await mount();
  const anchor = required(fixture, '#filters');
  anchor.style.cssText = 'position:fixed;inset-block-start:48px;inset-inline-start:48px';
  await trigger.click();
  await expect.element(dialog()).toBeVisible();
  await expect.poll(() => surface().getAttribute('data-side')).toBe('bottom');
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const height = anchor.getBoundingClientRect().height;
  anchor.style.insetBlockStart = `${String(window.innerHeight - height - 1)}px`;
  await expect.poll(() => surface().getAttribute('data-side')).toBe('top');
  expect(anchor.getBoundingClientRect().height).toBe(height);
  expect(surface().getBoundingClientRect().bottom).toBeLessThan(anchor.getBoundingClientRect().top);
});

it('S8 skips placement for unrelated DOM updates and stops sampling after close', async () => {
  const { popover, trigger } = await mount();
  const anchor = required(fixture, '#filters');
  const pane = document.createElement('section');
  pane.style.cssText =
    'position:fixed;inset-block-start:112px;inset-inline-start:120px;inline-size:70px;block-size:120px;overflow:clip';
  anchor.style.cssText =
    'display:block;min-inline-size:0;inline-size:100px;position:relative;inset-inline-start:-20px';
  anchor.before(pane);
  pane.append(anchor);
  const log = document.createElement('div');
  log.style.position = 'fixed';
  fixture.append(log);

  popover.open = true;
  await expect.element(dialog()).toBeVisible();
  const popup = surface();
  const bounds = anchor.getBoundingClientRect();
  const clip = pane.getBoundingClientRect();
  expect(Math.min(bounds.right, clip.right) - Math.max(bounds.left, clip.left)).toBeCloseTo(
    bounds.width * 0.7,
  );
  const nextFrame = async () => await new Promise((resolve) => requestAnimationFrame(resolve));
  await nextFrame();
  await nextFrame();

  const anchorReads = vi.spyOn(anchor, 'getBoundingClientRect');
  const placementReads = vi.spyOn(popup, 'getBoundingClientRect');
  try {
    for (let frame = 0; frame < 8; frame++) {
      log.append(document.createElement('span'));
      await nextFrame();
    }
    expect(anchorReads).toHaveBeenCalledTimes(8);
    expect(placementReads).not.toHaveBeenCalled();

    popover.open = false;
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(popup.matches(':popover-open')).toBe(false);
    anchorReads.mockClear();
    await nextFrame();
    await nextFrame();
    expect(anchorReads).not.toHaveBeenCalled();
  } finally {
    placementReads.mockRestore();
    anchorReads.mockRestore();
  }
});

it('S9 repositions an open popover when its gap changes', async () => {
  const { popover, trigger } = await mount();
  popover.style.setProperty('--ki-popover-gap', '8px');
  await trigger.click();
  await expect.element(dialog()).toBeVisible();
  const popup = surface();
  const anchor = required(fixture, '#filters').getBoundingClientRect();
  const before = popup.getBoundingClientRect();
  expect(before.top - anchor.bottom).toBeCloseTo(8);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  popover.style.setProperty('--ki-popover-gap', '24px');
  await expect.poll(() => popup.getBoundingClientRect().top - anchor.bottom).toBeCloseTo(24);
  expect(popup.getBoundingClientRect().width).toBeCloseTo(before.width);
  expect(popup.getBoundingClientRect().height).toBeCloseTo(before.height);
});

it('S8/S9 keeps the gap above the trigger when only the painted border grows', async () => {
  const { popover, trigger } = await mount();
  const anchor = required(fixture, '#filters');
  anchor.style.cssText = 'position:fixed;inset-block-end:0;inset-inline-start:48px';
  popover.style.setProperty('--ki-popover-gap', '8px');
  popover.style.setProperty('--ki-popover-border-width', '1px');
  await trigger.click();
  await expect.element(dialog()).toBeVisible();
  const popup = surface();
  const anchorTop = anchor.getBoundingClientRect().top;
  const gap = () => anchorTop - popup.getBoundingClientRect().bottom;
  await expect.poll(() => popup.getAttribute('data-side')).toBe('top');
  await expect.poll(gap).toBeCloseTo(8);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const before = popup.getBoundingClientRect();
  const contentHeight = popup.clientHeight;

  popover.style.setProperty('--ki-popover-border-width', '7px');
  expect(popup.clientHeight).toBe(contentHeight);
  expect(popup.getBoundingClientRect().height).toBeCloseTo(before.height + 12);
  expect(anchor.getBoundingClientRect().top).toBeCloseTo(anchorTop);
  await expect.poll(gap).toBeCloseTo(8);
});

it('S9 follows an override of the semantic surface', async () => {
  document.documentElement.style.setProperty('--ki-surface-raised', 'rgb(240, 246, 252)');
  const { trigger } = await mount();

  await trigger.click();

  await expect.element(dialog()).toBeVisible();
  expect(getComputedStyle(surface()).backgroundColor).toBe('rgb(240, 246, 252)');
});

if (browserCheckApplies('forced-colors')) {
  it('S10 aligns at RTL inline-start and keeps a visible border without motion', async (test) => {
    fixture.dir = 'rtl';
    await browserCommands.emulateReducedMotion('reduce');
    await browserCommands.emulateForcedColors('active');
    try {
      if (
        !matchMedia('(forced-colors: active)').matches &&
        !navigator.userAgent.includes('Chrome/')
      ) {
        test.skip('This engine does not emulate forced colours');
      }
      expect(matchMedia('(forced-colors: active)').matches).toBe(true);
      expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
      const { trigger } = await mount();
      await trigger.click();

      await expect.element(dialog()).toBeVisible();
      const anchor = required(fixture, '#filters');
      await expect
        .poll(() => surface().getBoundingClientRect().right - anchor.getBoundingClientRect().right)
        .toBeCloseTo(0, 0);
      const paint = getComputedStyle(surface());
      expect(Number.parseFloat(paint.borderInlineStartWidth)).toBeGreaterThan(0);
      expect(paint.borderInlineStartColor).not.toBe(paint.backgroundColor);
      expect(surface().getAnimations()).toHaveLength(0);
    } finally {
      await browserCommands.emulateForcedColors(null);
      await browserCommands.emulateReducedMotion(null);
    }
  });
}

it('S11 reflects application-driven open and close with one event per transition', async () => {
  const { popover, trigger } = await mount();
  const opened = vi.fn();
  const closed = vi.fn();
  popover.addEventListener('ki-open', opened);
  popover.addEventListener('ki-close', closed);

  popover.open = true;

  await expect.element(dialog()).toBeVisible();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(opened).toHaveBeenCalledTimes(1);
  popover.open = false;
  await expect.element(surface()).not.toBeVisible();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(closed).toHaveBeenCalledTimes(1);
});

it('S12 lets the slotted form submit its own data', async () => {
  const { popover, trigger } = await mount(
    `<form>${search}<button type="submit">Apply</button></form>`,
  );
  const form = popover.querySelector('form');
  if (!form) throw new Error('The popover has no form');
  const submit = vi.fn((event: SubmitEvent) => {
    event.preventDefault();
    return [...new FormData(form).entries()];
  });
  form.addEventListener('submit', submit);
  await trigger.click();

  await page.getByRole('button', { name: 'Apply' }).click();

  expect(submit).toHaveReturnedWith([['search', 'status:open']]);
});

it('S13 reactivating the trigger closes the filters and notifies the page once', async () => {
  const { popover, trigger } = await mount(search);
  const closed = vi.fn();
  fixture.addEventListener('ki-close', closed);
  try {
    await trigger.click();
    await expect.element(dialog()).toBeVisible();
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(closed).not.toHaveBeenCalled();

    await trigger.click();

    await expect.element(surface()).not.toBeVisible();
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(popover.open).toBe(false);
    expect(closed).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ target: popover, bubbles: true }),
    );
  } finally {
    fixture.removeEventListener('ki-close', closed);
  }
});

it('lets the higher surface own dismissal and keeps the lower surface usable', async () => {
  const { trigger } = await mount(search);
  await trigger.click();
  await expect.element(dialog()).toBeVisible();
  fixture.insertAdjacentHTML('beforeend', '<ki-notification-center open></ki-notification-center>');
  const notifications = page.getByRole('dialog', { name: 'Notifications' });
  await expect.element(notifications).toBeVisible();
  await notifications.getByRole('radio', { name: 'Mentions' }).click();
  expect(surface().matches(':popover-open')).toBe(true);
  await userEvent.keyboard('{Escape}');
  await expect.element(notifications).not.toBeInTheDocument();
  await expect.element(dialog()).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expectTriggerFocused(trigger.element());
});
