// @spec:072-ki-counter
import baseCss from '@kimen/tokens/css/base?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineAvatar } from '../../../dist/components/ki-avatar.js';
import { defineCustomElement as defineCounter } from '../../../dist/components/ki-counter.js';
import { defineCustomElement as defineIconButton } from '../../../dist/components/ki-icon-button.js';
import { expectFocused } from '../../../browser-tests/release-focus';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6"/></svg>';
const browserCommands = commands as unknown as {
  emulateColorScheme: (scheme: 'light' | 'dark' | null) => Promise<void>;
  emulateReducedMotion: (motion: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  defineAvatar();
  defineCounter();
  defineIconButton();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(html: string): void {
  fixture.innerHTML = html;
}

function host(selector: string): HTMLElement {
  const element = fixture.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing fixture element ${selector}`);
  return element;
}

function counterPart(element: HTMLElement): HTMLElement {
  const part = element.shadowRoot?.querySelector<HTMLElement>('[part="indicator"]');
  if (!part) throw new Error('The counter did not render its indicator part');
  return part;
}

function notificationButton(extra = ''): string {
  return `<ki-icon-button label="Notifications, 3 unread" ${extra}>${icon}
    <ki-counter slot="counter" value="3"></ki-counter>
  </ki-icon-button>`;
}

function notificationControl(): HTMLButtonElement {
  const control = host('ki-icon-button').shadowRoot?.querySelector('button');
  if (!control) throw new Error('The notification button did not render its control');
  return control;
}

it('S1: renders exact counts and caps overflow', async () => {
  mount(`<ki-counter value="3"></ki-counter>
    <ki-counter value="99"></ki-counter>
    <ki-counter value="120"></ki-counter>
    <ki-counter value="120" max="9"></ki-counter>`);
  await expect.element(page.getByText('3', { exact: true })).toBeVisible();
  await expect.element(page.getByText('99', { exact: true })).toBeVisible();
  await expect.element(page.getByText('99+', { exact: true })).toBeVisible();
  await expect.element(page.getByText('9+', { exact: true })).toBeVisible();
});

it('S2: removes the indicator from layout when the count becomes zero', async () => {
  mount('<ki-counter value="3" data-testid="counter"></ki-counter>');
  await expect.element(page.getByText('3', { exact: true })).toBeVisible();
  host('ki-counter').setAttribute('value', '0');
  await expect.element(page.getByTestId('counter')).not.toBeVisible();
  expect(host('ki-counter').getBoundingClientRect().width).toBe(0);
});

it('S3: puts a digit-free success dot on the round avatar edge', async () => {
  mount(`<ki-avatar label="Ana García, online" initials="AG">
    <ki-counter slot="counter" tone="success" value="3"></ki-counter>
  </ki-avatar>`);
  await expect.element(page.getByText('3', { exact: true })).toBeVisible();
  const counter = host('ki-counter');
  counter.setAttribute('dot', '');
  await expect.poll(() => counterPart(counter).textContent).toBe('');
  const rect = counter.getBoundingClientRect();
  const avatar = host('ki-avatar').getBoundingClientRect();
  expect(rect.width).toBeGreaterThan(0);
  expect(rect.width).toBeCloseTo(rect.height);
  const x = rect.right - rect.width / 2 - (avatar.left + avatar.width / 2);
  const y = rect.bottom - rect.height / 2 - (avatar.top + avatar.height / 2);
  expect(Math.abs(Math.hypot(x, y) - avatar.width / 2)).toBeLessThanOrEqual(0.5);
});

it('S4: follows a named link through ancestor scroll and hides when it disappears', async () => {
  mount(`<section style="block-size: 120px; overflow: auto">
    <div style="padding-block: 48px 120px">
      <a id="inbox-link" href="#inbox" style="display: block; inline-size: max-content; block-size: 20px">Inbox, 120 unread</a>
    </div>
  </section>
  <ki-counter for="inbox-link" value="120" data-testid="counter"></ki-counter>`);
  await expect.element(page.getByText('99+', { exact: true })).toBeVisible();
  const scroller = host('section');
  const link = host('#inbox-link');
  const counter = host('ki-counter');
  const indicator = counterPart(counter);
  const initial = indicator.getBoundingClientRect();
  const linkStart = link.getBoundingClientRect().top;
  expect(initial.right).toBeCloseTo(link.getBoundingClientRect().right);
  expect(initial.top).toBeCloseTo(linkStart);

  scroller.scrollTop = 24;
  expect(link.getBoundingClientRect().top).toBeCloseTo(linkStart - 24);
  await expect
    .poll(() => indicator.getBoundingClientRect().top - link.getBoundingClientRect().top)
    .toBeCloseTo(0);

  // Isolate one scroll frame after native scroll and observer events settle.
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const target = link.getBoundingClientRect();
  const reads = vi.spyOn(link, 'getBoundingClientRect');
  try {
    scroller.dispatchEvent(new Event('scroll'));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(reads).toHaveBeenCalledTimes(1);
    const badge = indicator.getBoundingClientRect();
    expect(badge.top).toBeCloseTo(target.top);
    expect(badge.right).toBeCloseTo(target.right);
  } finally {
    reads.mockRestore();
  }

  // Equal trailing padding and scrollport height leave the link touching
  // the clip edge at the scroll limit, with no visible area.
  scroller.scrollTop = scroller.scrollHeight;
  expect(link.getBoundingClientRect().bottom - scroller.getBoundingClientRect().top).toBeCloseTo(0);
  await expect.element(page.getByTestId('counter')).not.toBeVisible();
  scroller.scrollTop = 0;
  await expect.element(page.getByTestId('counter')).toBeVisible();

  link.style.visibility = 'hidden';
  await expect.element(page.getByTestId('counter')).not.toBeVisible();
  link.style.visibility = 'visible';
  await expect.element(page.getByTestId('counter')).toBeVisible();

  link.remove();
  await expect.element(page.getByTestId('counter')).not.toBeVisible();
});

it('rebinds a missing trigger when its ID appears in the same tree', async () => {
  mount('<ki-counter for="late-inbox" value="3" data-testid="counter"></ki-counter>');
  const counter = page.getByTestId('counter');
  await expect.element(counter).not.toBeVisible();

  const trigger = document.createElement('a');
  trigger.href = '#inbox';
  trigger.textContent = 'Inbox, 3 unread';
  fixture.prepend(trigger);
  trigger.id = 'late-inbox';

  await expect.element(counter).toBeVisible();
  expect(counterPart(host('ki-counter')).getBoundingClientRect().right).toBeCloseTo(
    trigger.getBoundingClientRect().right,
  );
});

it('S4 leaves a stationary, partially clipped anchor idle between updates', async () => {
  mount(`
    <div style="position: fixed; inset: 80px auto auto 120px;
      inline-size: 70px; block-size: 80px; overflow: clip">
      <button id="clipped-anchor" type="button" style="position: relative;
        inset-inline-start: -20px; inline-size: 100px">Inbox</button>
    </div>
    <ki-counter for="clipped-anchor" value="3"></ki-counter>
  `);
  const anchor = host('#clipped-anchor');
  const counter = host('ki-counter');
  const read = vi.spyOn(anchor, 'getBoundingClientRect');
  const nextFrame = window.requestAnimationFrame.bind(window);
  const frames = async () => {
    for (let frame = 0; frame < 8; frame += 1) await new Promise(nextFrame);
  };
  try {
    await expect.poll(() => counter.hasAttribute('data-anchor-positioned')).toBe(true);
    await frames();
    read.mockClear();
    await frames();
    expect(read).not.toHaveBeenCalled();

    const inline = counter.style.getPropertyValue('--_counter-anchor-inline');
    anchor.style.insetInlineStart = '-8px';
    await expect
      .poll(() => counter.style.getPropertyValue('--_counter-anchor-inline'))
      .not.toBe(inline);
  } finally {
    read.mockRestore();
  }
});

// Regression: a zero outset for dots once made the anchored inset invalid,
// so a dot named by `for` stayed at its static position.
it('anchors a dot to the top-end corner of the trigger named by its ID', async () => {
  mount(`<a id="presence-link" href="#presence" style="display: block; inline-size: max-content">Ana García, online</a>
  <ki-counter for="presence-link" dot tone="success" data-testid="counter"></ki-counter>`);
  await expect.element(page.getByTestId('counter')).toBeVisible();
  const dot = counterPart(host('ki-counter'));
  const link = host('#presence-link').getBoundingClientRect();

  expect(dot.getBoundingClientRect().right).toBeCloseTo(link.right);
  expect(dot.getBoundingClientRect().top).toBeCloseTo(link.top);
});

it('S5: keeps activation and tab order on the native button', async () => {
  mount(`<button id="before" type="button" tabindex="0">Before</button>${notificationButton()}
    <button type="button" tabindex="0">After</button>`);
  const iconButton = host('ki-icon-button');
  const click = vi.fn();
  iconButton.addEventListener('click', click);
  await expect
    .element(page.getByRole('button', { name: 'Notifications, 3 unread', exact: true }))
    .toBeVisible();
  host('#before').focus();
  await userEvent.keyboard('{Tab}');
  expect(iconButton.shadowRoot?.activeElement).toBe(notificationControl());
  await userEvent.keyboard('{Enter}');
  expect(click).toHaveBeenCalledTimes(1);
  await userEvent.keyboard('{Tab}');
  await expectFocused(page.getByRole('button', { name: 'After' }));
});

it('S6: exposes the complete host names and keeps the counters presentational', async () => {
  mount(`${notificationButton()}
    <ki-icon-button label="Messages, 120 unread">
      ${icon}<ki-counter slot="counter" value="120"></ki-counter>
    </ki-icon-button>
    <ki-avatar label="Ana García, online" initials="AG">
      <ki-counter slot="counter" tone="success" dot></ki-counter>
    </ki-avatar>`);
  await expect
    .element(page.getByRole('button', { name: 'Notifications, 3 unread', exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByRole('img', { name: 'Ana García, online', exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByRole('button', { name: 'Messages, 120 unread', exact: true }))
    .toBeVisible();
  await expect.element(page.getByText('99+', { exact: true })).toBeVisible();
  expect(
    [...fixture.querySelectorAll('ki-counter')].map((item) => item.getAttribute('aria-hidden')),
  ).toEqual(['true', 'true', 'true']);
  await expectAccessible(fixture);
});

it('S7: leaves count announcements to the page-owned polite region', async () => {
  mount(
    `${notificationButton()}<p role="status" aria-live="polite" data-testid="page-status"></p>`,
  );
  await expect.element(page.getByText('3', { exact: true })).toBeVisible();

  host('ki-counter').setAttribute('value', '4');
  host('ki-icon-button').setAttribute('label', 'Notifications, 4 unread');
  host('[role="status"]').textContent = '4 unread notifications';

  await expect
    .element(page.getByRole('button', { name: 'Notifications, 4 unread', exact: true }))
    .toBeVisible();
  await expect.element(page.getByTestId('page-status')).toHaveTextContent('4 unread notifications');
  await expect.element(page.getByText('4', { exact: true })).toBeVisible();
  expect(fixture.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  expect(host('ki-counter').shadowRoot?.querySelector('[role], [aria-live]')).toBeNull();
});

it('S8: repaints the surface and foreground when the counter tokens change', async () => {
  mount('<ki-counter value="3"></ki-counter>');
  await expect.element(page.getByText('3', { exact: true })).toBeVisible();
  const counter = host('ki-counter');

  counter.style.setProperty('--ki-counter-bg', 'rgb(16, 32, 48)');
  counter.style.setProperty('--ki-counter-fg', 'rgb(240, 248, 255)');

  const paint = getComputedStyle(counterPart(counter));
  expect(paint.backgroundColor).toBe('rgb(16, 32, 48)');
  expect(paint.color).toBe('rgb(240, 248, 255)');
});

it('S9: mirrors the count to the inline-end corner in RTL', async () => {
  mount(notificationButton('dir="rtl"'));
  await expect.element(page.getByText('3', { exact: true })).toBeVisible();
  const button = notificationControl().getBoundingClientRect();
  const counter = host('ki-counter').getBoundingClientRect();
  expect(counter.left).toBeLessThanOrEqual(button.left);
  expect(counter.right).toBeGreaterThan(button.left);
  expect(counter.top).toBeLessThanOrEqual(button.top);
  expect(counter.bottom).toBeGreaterThan(button.top);
});

it('S10: places a numeric counter at the top-end of an avatar', async () => {
  mount(`<ki-avatar label="Team inbox, 12 pending" initials="TI">
    <ki-counter slot="counter" value="12"></ki-counter>
  </ki-avatar>`);
  await expect.element(page.getByText('12', { exact: true })).toBeVisible();
  const avatar = host('ki-avatar').getBoundingClientRect();
  const counter = host('ki-counter').getBoundingClientRect();

  expect(counter.top).toBeCloseTo(avatar.top);
  expect(counter.right).toBeCloseTo(avatar.right);
  expect(counter.bottom).toBeLessThan(avatar.top + avatar.height / 2);
});

it.each(['light', 'dark'] as const)(
  'S11: matches the page and card surfaces in %s',
  async (scheme) => {
    const root = document.documentElement;
    const originalTheme = root.getAttribute('data-ki-theme');
    const pageStyles = document.createElement('style');
    pageStyles.textContent = `${material3Css}\n${baseCss}`;
    document.head.append(pageStyles);
    try {
      await browserCommands.emulateReducedMotion('reduce');
      await browserCommands.emulateColorScheme(scheme);
      mount(`<ki-counter value="3"></ki-counter>
      <section style="background-color: var(--ki-surface-s2); --ki-counter-ring: var(--ki-surface-s2)">
        <ki-counter value="8"></ki-counter>
      </section>`);
      await expect.element(page.getByText('3', { exact: true })).toBeVisible();
      await expect.element(page.getByText('8', { exact: true })).toBeVisible();

      const onPage = counterPart(host('ki-counter'));
      const inCard = counterPart(host('section ki-counter'));
      for (const [theme, width] of [
        ['onmars', '1px'],
        ['material3', '2px'],
      ] as const) {
        root.setAttribute('data-ki-theme', theme);
        const ring = getComputedStyle(onPage).boxShadow;
        expect(ring).toContain(getComputedStyle(root).backgroundColor);
        expect(ring).toContain(`0px 0px 0px ${width}`);
        expect(getComputedStyle(inCard).boxShadow).toContain(
          getComputedStyle(host('section')).backgroundColor,
        );
      }
    } finally {
      if (originalTheme === null) root.removeAttribute('data-ki-theme');
      else root.setAttribute('data-ki-theme', originalTheme);
      pageStyles.remove();
      await browserCommands.emulateColorScheme(null);
      await browserCommands.emulateReducedMotion(null);
    }
  },
);

it('S12: fills the themed dot diameter and keeps both trigger attachments aligned', async () => {
  mount(`<ki-avatar label="Ana García, online" initials="AG">
      <ki-counter slot="counter" dot></ki-counter>
    </ki-avatar>
    <ki-icon-button label="Notifications, new">${icon}
      <ki-counter slot="counter" dot></ki-counter>
    </ki-icon-button>
    <div style="inline-size: var(--ki-counter-dot-size)"></div>`);
  await expect.element(page.getByRole('button', { name: 'Notifications, new' })).toBeVisible();
  await expect
    .poll(() =>
      [...fixture.querySelectorAll('ki-counter')].filter((counter) =>
        counter.shadowRoot?.querySelector('[part="indicator"]'),
      ),
    )
    .toHaveLength(2);

  const diameter = host('div').getBoundingClientRect().width;
  function checkDotFill(trigger: string): DOMRect {
    const part = counterPart(host(`${trigger} ki-counter`));
    const paint = getComputedStyle(part);
    const box = part.getBoundingClientRect();
    const borderInline =
      Number.parseFloat(paint.borderLeftWidth) + Number.parseFloat(paint.borderRightWidth);
    const borderBlock =
      Number.parseFloat(paint.borderTopWidth) + Number.parseFloat(paint.borderBottomWidth);
    expect(box.width - borderInline, trigger).toBeCloseTo(diameter);
    expect(box.height - borderBlock, trigger).toBeCloseTo(diameter);
    return box;
  }
  const presence = checkDotFill('ki-avatar');
  const notification = checkDotFill('ki-icon-button');
  const avatar = host('ki-avatar').getBoundingClientRect();
  const inset = (avatar.width / 2) * (1 - 1 / Math.SQRT2) - diameter / 2;
  expect(avatar.right - presence.right).toBeCloseTo(inset, 1);
  expect(avatar.bottom - presence.bottom).toBeCloseTo(inset, 1);
  const button = notificationControl().getBoundingClientRect();
  expect(notification.right).toBeCloseTo(button.right);
  expect(notification.top).toBeCloseTo(button.top);
});

it('updates its count without animations under reduced motion', async () => {
  await browserCommands.emulateReducedMotion('reduce');
  try {
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    mount('<ki-counter value="3"></ki-counter>');
    await expect.element(page.getByText('3', { exact: true })).toBeVisible();

    const counter = host('ki-counter');
    counter.setAttribute('value', '4');

    await expect.element(page.getByText('4', { exact: true })).toBeVisible();
    const part = counterPart(counter);
    expect(getComputedStyle(part).animationName).toBe('none');
    expect(getComputedStyle(part).transitionDuration).toBe('0s');
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});
