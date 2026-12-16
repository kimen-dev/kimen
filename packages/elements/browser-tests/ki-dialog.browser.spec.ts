// @spec:062-solid-surface-background
import material3Css from '@kimen/tokens/css/material3?raw';
// @spec:012-ki-dialog
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). mock-doc has no showModal,
// top layer, inertness, Escape close requests, or ::backdrop.
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineCustomElement as defineKiAlert } from '../dist/components/ki-alert.js';
import { defineCustomElement as defineKiButton } from '../dist/components/ki-button.js';
import { defineCustomElement } from '../dist/components/ki-dialog.js';
import { defineCustomElement as defineKiVideo } from '../dist/components/ki-video.js';
import { expectAccessible, settleEntryMotion } from './axe';
import { repaintedUnderForcedDark } from './color-scheme';
import { whileKeyHeld } from './keyboard';
import { contrast, over, parseColor, surfaceOf, textRatio } from './modes';
import { moveToNewParent } from './reconnect';

import { resolvedColorToken } from './resolved-token';
import { SCHEMES, settleAnimations, THEMES, themeDocument } from './modes';

type CloseReason = 'method' | 'escape' | 'backdrop' | 'command';
type KiCloseEvent = CustomEvent<{
  reason: CloseReason;
  openingId: number;
  phase: 'request' | 'completion';
}>;
type KiOpenEvent = CustomEvent<{ openingId: number }>;
type KiDialogElement = HTMLElement & {
  close: () => Promise<void>;
  closeOnBackdrop: boolean;
  description?: string;
  heading: string;
  open: boolean;
  show: () => Promise<void>;
};

const STYLE_ID = 'ki-dialog-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-dialog-browser-material3-token-style';
const browserCommands = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
  accessibilityTree: () => Promise<{ role: string; name: string; focused: boolean }[] | null>;
};
beforeAll(() => {
  defineCustomElement();
  defineKiAlert();
  defineKiButton();
  defineKiVideo();
});

function ensureTokens(): void {
  if (document.getElementById(STYLE_ID)) {
    return;
  }

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = tokensCss;
  document.head.append(style);
}

function ensureMaterial3Tokens(): void {
  if (document.getElementById(MATERIAL3_STYLE_ID)) {
    return;
  }

  const style = document.createElement('style');
  style.id = MATERIAL3_STYLE_ID;
  style.textContent = material3Css;
  document.head.append(style);
}

function cleanup(): void {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
}

async function waitFor(condition: () => boolean, message: string): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!condition() && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  expect(condition(), message).toBe(true);
}

async function mountDialog(
  attributes: Record<string, string | boolean> = {},
  parent: ParentNode = document.body,
  content = `
    <p>This action permanently deletes your account.</p>
    <button slot="footer" type="button">Cancel</button>
    <button slot="footer" type="button">Delete</button>
  `,
): Promise<KiDialogElement> {
  ensureTokens();
  const el = document.createElement('ki-dialog') as KiDialogElement;
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === 'boolean') {
      el.toggleAttribute(name, value);
    } else {
      el.setAttribute(name, value);
    }
  }
  el.heading = 'Delete account?';
  el.innerHTML = content;
  parent.appendChild(el);
  await customElements.whenDefined('ki-dialog');
  await waitFor(
    () => Boolean(el.shadowRoot?.querySelector('dialog')),
    'ki-dialog rendered shadow anatomy',
  );
  // The footer region shows its actions one render after the dialog loads.
  // Until then they cannot take focus, so a test that opens the dialog and
  // presses Tab at once would race that render. The enter transition used to
  // hide the race; under reduced motion there is none, and nothing may rest
  // on it.
  await waitFor(() => footerSettled(el), 'ki-dialog footer region matches its actions');
  return el;
}

/** The footer region is shown exactly when the dialog has footer actions. */
function footerSettled(el: KiDialogElement): boolean {
  const footer = el.shadowRoot?.querySelector<HTMLElement>('[part="footer"]');
  return footer?.hidden === !el.querySelector('[slot="footer"]');
}

function internalDialog(el: KiDialogElement): HTMLDialogElement {
  const dialog = el.shadowRoot?.querySelector('dialog');
  expect(dialog).toBeInstanceOf(HTMLDialogElement);
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new Error('ki-dialog did not render an internal native dialog');
  }
  return dialog;
}

function bodyPart(el: KiDialogElement): HTMLElement {
  const body = el.shadowRoot?.querySelector<HTMLElement>('[part="body"]');
  expect(body).toBeInstanceOf(HTMLElement);
  if (!(body instanceof HTMLElement)) {
    throw new Error('ki-dialog did not render body part');
  }
  return body;
}

function requireEl(root: ParentNode, selector: string): HTMLElement {
  const el = root.querySelector<HTMLElement>(selector);
  expect(el).not.toBeNull();
  if (!el) {
    throw new Error(`missing ${selector}`);
  }
  return el;
}

function activeElementDeep(root: Document | ShadowRoot = document): Element | null {
  const active = root.activeElement;
  if (active?.shadowRoot?.activeElement) {
    return activeElementDeep(active.shadowRoot);
  }
  return active;
}

function footerButton(el: KiDialogElement, label: string): HTMLButtonElement {
  const button = [...el.querySelectorAll<HTMLButtonElement>('button[slot="footer"]')].find(
    (candidate) => candidate.textContent === label,
  );
  expect(button).toBeInstanceOf(HTMLButtonElement);
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`Missing footer button: ${label}`);
  }
  return button;
}

async function openDialog(el: KiDialogElement): Promise<void> {
  await el.show();
  await waitFor(() => el.open && internalDialog(el).open, 'dialog opened modally');
  // Geometry and whole-dialog axe scans use the settled surface.
  await settleEntryMotion();
  expect(getComputedStyle(internalDialog(el)).opacity, 'dialog enter settled').toBe('1');
}

describe('S6 S14 focus and contrast during modal entry', () => {
  const cases = (['onmars', 'material3'] as const).flatMap((theme) =>
    (['light', 'dark'] as const).flatMap((scheme) =>
      ([false, true] as const).flatMap((reduced) =>
        (['never', 'always'] as const).map((fullscreen) => ({
          theme,
          scheme,
          reduced,
          fullscreen,
        })),
      ),
    ),
  );

  afterAll(async () => {
    await browserCommands.emulateReducedMotion(null);
    cleanup();
  });

  it.each(cases)(
    '$theme $scheme, reduced motion $reduced, fullscreen $fullscreen',
    async ({ theme, scheme, reduced, fullscreen }) => {
      // Keep the previous closed shadow root connected while changing the
      // preference. WebKit otherwise retains the old shadow media styles.
      await browserCommands.emulateReducedMotion(reduced ? 'reduce' : null);
      await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(reduced);
      cleanup();
      ensureMaterial3Tokens();
      document.documentElement.dataset.kiTheme = theme;
      document.documentElement.dataset.kiColorScheme = scheme;
      const opener = document.createElement('button');
      opener.textContent = 'Review';
      document.body.append(opener);
      const el = await mountDialog(
        { fullscreen },
        document.body,
        '<p>Review the decision.</p><ki-button slot="footer" variant="quaternary" autofocus>Cancel</ki-button>',
      );
      const dialog = internalDialog(el);
      const button = requireEl(el, 'ki-button');
      await waitFor(() => Boolean(button.shadowRoot?.querySelector('button')), 'action rendered');
      const shadow = button.shadowRoot;
      if (!shadow) throw new Error('Cancel action did not render');
      const action = requireEl(shadow, 'button');
      let opacityAtFocus: string | undefined;
      action.addEventListener(
        'focus',
        () => {
          opacityAtFocus = getComputedStyle(dialog).opacity;
        },
        { once: true },
      );

      const frames = new Promise<Animation[]>((resolve) => {
        opener.addEventListener(
          'click',
          () => {
            void el.show();
            requestAnimationFrame(() => {
              const animations = dialog.getAnimations();
              for (const animation of animations) animation.pause();
              resolve(animations);
            });
          },
          { once: true },
        );
      });
      opener.focus();
      await userEvent.keyboard('{Enter}');
      const animations = await frames;

      expect(opacityAtFocus, 'opacity when the action first receives focus').toBe('1');
      for (const progress of [0, 0.5]) {
        for (const animation of animations) {
          animation.currentTime = Number(animation.effect?.getTiming().duration) * progress;
        }
        expect(activeElementDeep(), 'focused action').toBe(action);
        expect(getComputedStyle(dialog).opacity, 'panel opacity').toBe('1');
        expect(textRatio(action), 'action text contrast').toBeGreaterThanOrEqual(4.5);
        const outline = getComputedStyle(action);
        expect(outline.outlineStyle).toBe('solid');
        expect(parseFloat(outline.outlineWidth)).toBeGreaterThan(0);
        const surface = surfaceOf(dialog);
        expect(
          contrast(over(parseColor(outline.outlineColor), surface), surface),
        ).toBeGreaterThanOrEqual(3);
        expect(getComputedStyle(dialog).translate === 'none').toBe(reduced);
        expect(getComputedStyle(dialog).scale === 'none').toBe(reduced);
      }

      for (const animation of animations) animation.finish();
      const closed = nextClose(el);
      await userEvent.keyboard('{Escape}');
      await closed;
      await expect.poll(() => document.activeElement).toBe(opener);
    },
  );
});

function nextClose(el: KiDialogElement): Promise<KiCloseEvent> {
  return new Promise((resolve) => {
    el.addEventListener(
      'ki-close',
      (event) => {
        resolve(event as KiCloseEvent);
      },
      { once: true },
    );
  });
}

describe('ki-dialog live content and interaction boundaries', () => {
  it('S1 updates footer visibility when actions are added and removed while open', async () => {
    cleanup();
    const el = await mountDialog({}, document.body, '<p>Review the decision.</p>');
    await openDialog(el);
    const footer = requireEl(internalDialog(el), '[part="footer"]');
    expect(footer.hidden).toBe(true);

    const action = document.createElement('button');
    action.slot = 'footer';
    action.textContent = 'Confirm';
    el.append(action);
    await expect.poll(() => footer.hidden).toBe(false);
    await expect.element(action).toBeVisible();

    action.remove();
    await expect.poll(() => footer.hidden).toBe(true);
    expect(el.open).toBe(true);
    await el.close();
  });

  it('S9 updates the visible title and accessible name, and removes a blank title', async () => {
    cleanup();
    const el = await mountDialog();
    await openDialog(el);
    el.heading = 'Keep the account?';
    await expect.element(page.getByRole('dialog', { name: 'Keep the account?' })).toBeVisible();
    await expect.element(page.getByRole('heading', { name: 'Keep the account?' })).toBeVisible();

    el.heading = '   ';
    await expect.element(page.getByRole('dialog')).toHaveAccessibleName('');
    expect(el.shadowRoot?.querySelector('[part="heading"]')).toBeNull();
    expect(el.open).toBe(true);
    await el.close();
  });

  it('S7 preserves forward and reverse tab order and ignores unrelated keys', async () => {
    cleanup();
    // Explicit stops keep the native fixture buttons in macOS WebKit's Tab order.
    const el = await mountDialog(
      {},
      document.body,
      `
      <button slot="footer" type="button" tabindex="0">First</button>
      <button slot="footer" type="button" tabindex="0">Middle</button>
      <button slot="footer" type="button" tabindex="0">Last</button>
    `,
    );
    await openDialog(el);
    const first = footerButton(el, 'First');
    const middle = footerButton(el, 'Middle');
    const last = footerButton(el, 'Last');
    first.focus();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await expect.poll(() => document.activeElement).toBe(last);
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(last);
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await expect.poll(() => document.activeElement).toBe(middle);
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => document.activeElement).toBe(last);
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => document.activeElement).toBe(first);
    await el.close();
  });

  it('S4 a press on the backdrop released inside does not dismiss or arm a later click', async () => {
    cleanup();
    const el = await mountDialog({ 'close-on-backdrop': true });
    await openDialog(el);
    const dialog = internalDialog(el);
    const rect = dialog.getBoundingClientRect();
    const outside = { clientX: rect.left - 4, clientY: rect.top + rect.height / 2 };
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, ...outside }));
    dialog.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      }),
    );
    expect(dialog.open).toBe(true);

    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, ...outside }));
    expect(dialog.open).toBe(true);
    expect(el.open).toBe(true);
    await el.close();
  });
});

async function backdropClick(el: KiDialogElement, armInside = false): Promise<void> {
  const dialog = internalDialog(el);
  const rect = dialog.getBoundingClientRect();
  const outsideX = rect.left - 4;
  const outsideY = rect.top + rect.height / 2;
  const insideX = rect.left + rect.width / 2;
  const insideY = rect.top + rect.height / 2;
  const downX = armInside ? insideX : outsideX;
  const downY = armInside ? insideY : outsideY;

  dialog.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      clientX: downX,
      clientY: downY,
    }),
  );
  dialog.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      clientX: outsideX,
      clientY: outsideY,
    }),
  );
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

describe('ki-dialog in a real browser', () => {
  it('S1 S5 has zero axe violations in closed and open states under the default theme', async () => {
    cleanup();
    const main = document.createElement('main');
    document.body.append(main);
    const el = await mountDialog({}, main);

    await expectAccessible(main);

    await openDialog(el);
    await expectAccessible(main);
  });

  it('S1 opening the dialog presents it above an inert page', async () => {
    cleanup();
    const main = document.createElement('main');
    const opener = document.createElement('button');
    opener.textContent = 'Delete account';
    const behind = document.createElement('button');
    behind.textContent = 'Background action';
    main.append(opener, behind);
    document.body.append(main);
    const el = await mountDialog();
    main.append(el);
    let behindClicks = 0;
    behind.addEventListener('click', () => {
      behindClicks += 1;
    });
    opener.addEventListener('click', () => {
      void el.show();
    });

    await userEvent.click(opener);
    await waitFor(() => el.open && internalDialog(el).open, 'dialog opened from invoker');
    await userEvent.click(behind, { force: true }).catch(() => undefined);
    behind.focus();

    expect(behindClicks).toBe(0);
    expect(document.activeElement).not.toBe(behind);
    expect(internalDialog(el).matches(':modal')).toBe(true);
  });

  it('S2 activating Cancel closes the modal and reports one method dismissal to the page', async () => {
    cleanup();
    const region = document.createElement('main');
    document.body.append(region);
    const el = await mountDialog({}, region);
    const cancel = footerButton(el, 'Cancel');
    cancel.addEventListener('click', () => void el.close());
    const events: KiCloseEvent[] = [];
    region.addEventListener('ki-close', (event) => {
      event.preventDefault();
      events.push(event as KiCloseEvent);
    });
    await openDialog(el);

    await userEvent.click(cancel);

    await expect
      .element(page.getByRole('dialog', { name: 'Delete account?' }))
      .not.toBeInTheDocument();
    await expect.poll(() => events.map(({ detail }) => detail.reason)).toEqual(['method']);
    expect(internalDialog(el).open).toBe(false);
    expect(el.open).toBe(false);
    expect(events[0]).toMatchObject({
      target: el,
      bubbles: true,
      composed: true,
      cancelable: true,
    });
  });

  it('S3 clicking the backdrop does not close the dialog by default', async () => {
    cleanup();
    const el = await mountDialog();
    await openDialog(el);

    await backdropClick(el);

    expect(el.open).toBe(true);
    expect(internalDialog(el).open).toBe(true);
  });

  it('S4 opt-in backdrop dismissal closes with reason backdrop and guards press-inside misfires', async () => {
    cleanup();
    const el = await mountDialog({ 'close-on-backdrop': true });
    await openDialog(el);

    await backdropClick(el, true);
    expect(el.open).toBe(true);

    const closed = nextClose(el);
    await backdropClick(el);
    const event = await closed;

    expect(el.open).toBe(false);
    expect(event.detail.reason).toBe('backdrop');
  });

  it('S17 close-on-backdrop="false" keeps the dialog open on a backdrop click', async () => {
    cleanup();
    const el = await mountDialog({ 'close-on-backdrop': 'false' });
    expect(el.closeOnBackdrop).toBe(false);

    await openDialog(el);
    await backdropClick(el, true);
    await backdropClick(el);
    expect(el.open).toBe(true);
    expect(internalDialog(el).matches(':modal')).toBe(true);
    await el.close();
  });

  it('S15 programmatic close reports exactly one close event and no-op guards report none', async () => {
    cleanup();
    const el = await mountDialog();
    const events: CloseReason[] = [];
    el.addEventListener('ki-close', (event) => {
      events.push((event as KiCloseEvent).detail.reason);
    });

    await openDialog(el);
    await el.show();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(events).toEqual([]);

    await el.close();
    await waitFor(() => events.length === 1, 'method close emitted once');
    expect(events).toEqual(['method']);
    await expect
      .element(page.getByRole('dialog', { name: 'Delete account?' }))
      .not.toBeInTheDocument();
    expect(internalDialog(el).matches(':modal')).toBe(false);

    await el.close();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(events).toEqual(['method']);

    await openDialog(el);
    el.removeAttribute('open');
    await waitFor(() => events.length === 2, 'open removal emitted once');
    expect(events).toEqual(['method', 'method']);
  });

  it('S15 body content taller than the viewport scrolls inside part body', async () => {
    cleanup();
    const el = await mountDialog();
    const filler = document.createElement('div');
    filler.style.blockSize = '200vh';
    filler.textContent = 'Long critical details';
    el.prepend(filler);

    await openDialog(el);
    const dialogRect = internalDialog(el).getBoundingClientRect();
    const body = bodyPart(el);

    expect(dialogRect.height).toBeLessThanOrEqual(window.innerHeight);
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  });

  // The window can change size while no dialog is in the document: a phone
  // turned, a window resized, a dialog a framework mounts only to open it.
  // The next dialog has to fit the window it opens in. WebKit resolves
  // viewport units in a component's styles against the window size the last
  // instance saw when no instance was there to see the resize.
  it('S15 a dialog created after the window shrank fits the window it opens in', async () => {
    cleanup();
    const details = '<p>Line of the details.</p>'.repeat(14);
    try {
      const before = await mountDialog({}, document.body, details);
      await openDialog(before);
      await before.close();
      before.remove();

      await page.viewport(320, 256);
      const el = await mountDialog({}, document.body, details);
      await openDialog(el);

      const box = internalDialog(el).getBoundingClientRect();
      expect(box.height).toBeLessThanOrEqual(window.innerHeight);
      expect(box.width).toBeLessThanOrEqual(window.innerWidth);
      const body = bodyPart(el);
      expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
      await el.close();
    } finally {
      await page.viewport(414, 896);
    }
  });

  // WCAG 2.1.1 at 400% zoom (320x256): the body is the only way to read the
  // overflowing copy, so it has to be a Tab stop that the native scroll keys
  // operate — and stop being one as soon as the content fits again.
  it('S7 S15 an overflowing body is a Tab stop that scrolls from the keyboard', async () => {
    cleanup();
    await page.viewport(320, 256);
    try {
      const main = document.createElement('main');
      document.body.append(main);
      const el = await mountDialog(
        {},
        main,
        `${'<p>Line of the details.</p>'.repeat(14)}
         <ki-button slot="footer" id="cancel">Cancel</ki-button>
         <ki-button slot="footer" id="delete">Delete</ki-button>`,
      );
      const cancel = requireEl(el, '#cancel');
      const remove = requireEl(el, '#delete');
      await waitFor(
        () => Boolean(remove.shadowRoot?.querySelector('button')),
        'ki-button actions hydrated',
      );
      await openDialog(el);
      const body = bodyPart(el);
      expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
      await expect.poll(() => cancel.shadowRoot?.contains(activeElementDeep())).toBe(true);

      // The body precedes the footer actions, so Shift+Tab from the first
      // action reaches it, with a visible focus indicator.
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      await expect.poll(() => activeElementDeep()).toBe(body);
      expect(getComputedStyle(body).outlineStyle).not.toBe('none');

      // Exercise the native scroll keys while the body still has the focus
      // reached by Tab. Run the audit's pointer and motion setup afterwards.
      expect(getComputedStyle(body).overflowY).toBe('auto');
      expect(body.scrollTop).toBe(0);
      let arrowDown: KeyboardEvent | undefined;
      body.addEventListener(
        'keydown',
        (event) => {
          arrowDown = event;
        },
        { once: true },
      );
      // Held, not tapped: in macOS WebKit a tap scrolls no focused scroller,
      // a plain overflow:auto div in this harness included (whileKeyHeld).
      await whileKeyHeld('ArrowDown', () => expect.poll(() => body.scrollTop).toBeGreaterThan(0));
      expect(arrowDown).toMatchObject({ key: 'ArrowDown', defaultPrevented: false });
      await userEvent.keyboard('{End}');
      await expect
        .poll(() => Math.ceil(body.scrollTop + body.clientHeight))
        .toBeGreaterThanOrEqual(body.scrollHeight);
      body.scrollTop = 0;
      await expectAccessible(main);

      // The cycle is body -> Cancel -> Delete -> body, in both directions.
      await userEvent.keyboard('{Tab}');
      await expect.poll(() => cancel.shadowRoot?.contains(activeElementDeep())).toBe(true);
      await userEvent.keyboard('{Tab}');
      await expect.poll(() => remove.shadowRoot?.contains(activeElementDeep())).toBe(true);
      await userEvent.keyboard('{Tab}');
      await expect.poll(() => activeElementDeep()).toBe(body);
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      await expect.poll(() => remove.shadowRoot?.contains(activeElementDeep())).toBe(true);

      // Room for the whole copy: the body leaves the cycle again.
      await page.viewport(414, 896);
      await expect.poll(() => body.scrollHeight <= body.clientHeight).toBe(true);
      await expect.poll(() => body.tabIndex).toBe(-1);
      await userEvent.keyboard('{Tab}');
      await expect.poll(() => cancel.shadowRoot?.contains(activeElementDeep())).toBe(true);

      await el.close();
    } finally {
      await page.viewport(414, 896);
    }
  });

  // The stop is there on open, before any key is pressed (what a scan of the
  // open dialog sees), and a dialog moved in the document keeps getting it.
  it('S15 an overflowing body is a Tab stop as soon as the dialog opens, also after it is moved', async () => {
    cleanup();
    await page.viewport(320, 256);
    try {
      const el = await mountDialog(
        {},
        document.body,
        `${'<p>Line of the details.</p>'.repeat(14)}
         <button slot="footer" type="button">Close</button>`,
      );
      await openDialog(el);
      await expect.poll(() => bodyPart(el).tabIndex).toBe(0);
      await el.close();
      // The exit fade finishes and the body, without a box, drops its stop.
      await waitFor(
        () => getComputedStyle(internalDialog(el)).display === 'none',
        'dialog exit settled before the move',
      );
      await expect.poll(() => bodyPart(el).tabIndex).toBe(-1);

      const section = document.createElement('section');
      document.body.append(section);
      section.append(el);
      await openDialog(el);

      await expect.poll(() => bodyPart(el).tabIndex).toBe(0);
      await el.close();
    } finally {
      await page.viewport(414, 896);
    }
  });

  it('S1 a moved dialog reconciles its open request and closes once', async () => {
    cleanup();
    const el = await mountDialog();
    const openings: number[] = [];
    el.addEventListener('ki-open', (event) => {
      openings.push((event as KiOpenEvent).detail.openingId);
    });
    const events: CloseReason[] = [];
    el.addEventListener('ki-close', (event) => {
      events.push((event as KiCloseEvent).detail.reason);
    });
    await openDialog(el);

    // Removal takes a native dialog out of the top layer and leaves it open:
    // back in the document it would sit in the page flow, open and not modal.
    moveToNewParent(el);

    await waitFor(() => internalDialog(el).matches(':modal'), 'moved dialog is modal again');
    expect(el.open).toBe(true);
    expect(el.hasAttribute('open')).toBe(true);
    expect(events).toEqual([]);
    expect(openings).toEqual([1, 2]);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => events.length === 1, 'moved dialog reported its close');
    expect(events).toEqual(['escape']);
    expect(el.open).toBe(false);
    expect(internalDialog(el).open).toBe(false);
  });

  it('S15 S19 retires A on detached close and announces B when reattached', async () => {
    cleanup();
    const el = await mountDialog();
    const openings: number[] = [];
    const dismissals: number[] = [];
    el.addEventListener('ki-open', (event) => {
      openings.push((event as KiOpenEvent).detail.openingId);
    });
    el.addEventListener('ki-close', (event) => {
      dismissals.push((event as KiCloseEvent).detail.openingId);
    });
    await openDialog(el);

    el.remove();
    await el.close();
    await el.show();
    document.body.append(el);

    await waitFor(() => internalDialog(el).matches(':modal'), 'B becomes modal');
    expect(dismissals).toEqual([]);
    expect(openings).toHaveLength(2);
    expect(openings[1]).not.toBe(openings[0]);
    expect(el.open).toBe(true);

    await el.close();
    await expect.poll(() => dismissals).toEqual([openings[1]]);
  });

  it('S1 S19 S25 carries a pending opening through removal during beforetoggle', async () => {
    cleanup();
    const el = await mountDialog();
    const dialog = internalDialog(el);
    const opened = vi.fn();
    const closed = vi.fn();
    el.addEventListener('ki-open', opened);
    el.addEventListener('ki-close', closed);
    dialog.addEventListener(
      'beforetoggle',
      () => {
        el.remove();
      },
      { once: true },
    );

    await el.show();
    expect(el.isConnected).toBe(false);
    expect(el.open).toBe(true);
    expect(opened).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();

    document.body.append(el);
    await expect.poll(() => dialog.matches(':modal')).toBe(true);
    expect(opened).toHaveBeenCalledOnce();
    await el.close();
    expect(closed).toHaveBeenCalledOnce();
  });

  it('S1 S19 S25 consumes an open reasserted during a beforetoggle veto', async () => {
    cleanup();
    const el = await mountDialog();
    const dialog = internalDialog(el);
    let attempts = 0;
    const veto = (event: ToggleEvent) => {
      if (event.newState !== 'open') return;
      event.preventDefault();
      attempts++;
      // Bound the old microtask loop so a regression reports an assertion.
      if (attempts < 3) el.open = true;
    };
    dialog.addEventListener('beforetoggle', veto);

    await el.show();
    expect(attempts).toBe(1);
    expect(el.open).toBe(false);
    expect(dialog.open).toBe(false);
    dialog.removeEventListener('beforetoggle', veto);

    await el.show();
    expect(dialog.matches(':modal')).toBe(true);
  });

  it('S1 S19 discards a beforetoggle veto and closes the next presentation with its own ID', async () => {
    cleanup();
    const el = await mountDialog();
    const dialog = internalDialog(el);
    const opened: number[] = [];
    const closed: number[] = [];
    el.addEventListener('ki-open', (event) => {
      opened.push((event as KiOpenEvent).detail.openingId);
    });
    el.addEventListener('ki-close', (event) => {
      closed.push((event as KiCloseEvent).detail.openingId);
    });
    dialog.addEventListener(
      'beforetoggle',
      (event) => {
        event.preventDefault();
      },
      { once: true },
    );

    await el.show();
    expect(dialog.open).toBe(false);
    expect(dialog.matches(':modal')).toBe(false);
    expect(el.open).toBe(false);
    expect(opened).toEqual([]);

    await el.close();
    await openDialog(el);
    expect(opened).toEqual([1]);
    await el.close();
    await expect.poll(() => closed).toEqual([1]);
  });

  it.each([
    ['close()', false],
    ['open=false', false],
    ['close()', true],
  ] as const)(
    'S1 S19 S25 drains requests made during beforetoggle (%s, veto: %s)',
    async (close, veto) => {
      cleanup();
      const el = await mountDialog();
      const dialog = internalDialog(el);
      const events: [string, number][] = [];
      el.addEventListener('ki-open', (event) => {
        expect(dialog.matches(':modal')).toBe(true);
        events.push(['open', (event as KiOpenEvent).detail.openingId]);
      });
      el.addEventListener('ki-close', (event) => {
        events.push(['close', (event as KiCloseEvent).detail.openingId]);
      });
      dialog.addEventListener(
        'beforetoggle',
        (event) => {
          if (veto) event.preventDefault();
          if (close === 'close()') void el.close();
          else el.open = false;
        },
        { once: true },
      );

      await el.show();
      expect(dialog.matches(':modal')).toBe(false);
      expect(el.open).toBe(false);

      await el.show();
      expect(dialog.matches(':modal')).toBe(true);
      await el.close();
      await expect
        .poll(() => events)
        .toEqual(
          veto
            ? [
                ['open', 1],
                ['close', 1],
              ]
            : [
                ['open', 1],
                ['close', 1],
                ['open', 2],
                ['close', 2],
              ],
        );
    },
  );

  it.each(['property', 'method', 'property behind a render'] as const)(
    'S15 S19 S25 reopens after a native dismissal requested through the %s',
    async (request) => {
      cleanup();
      const el = await mountDialog();
      const dialog = internalDialog(el);
      const blocker = request === 'property behind a render' ? await mountDialog() : undefined;
      const order: string[] = [];
      blocker?.addEventListener('ki-open', () => {
        order.push('blocker');
      });
      const opened: number[] = [];
      const closed: KiCloseEvent['detail'][] = [];
      el.addEventListener('ki-open', (event) => {
        order.push('dialog');
        opened.push((event as KiOpenEvent).detail.openingId);
      });
      el.addEventListener('ki-close', (event) => {
        closed.push((event as KiCloseEvent).detail);
      });

      await el.show();
      dialog.addEventListener(
        'beforetoggle',
        () => {
          if (blocker) {
            blocker.heading = 'Deferred presentation';
            void blocker.show();
          }
          el.heading = 'Reopened decision';
          expect(el.open).toBe(false);
          if (request === 'method') void el.show();
          else el.open = true;
        },
        { once: true },
      );
      dialog.close();

      expect(dialog.open).toBe(false);
      await expect.poll(() => opened).toEqual([1, 2]);
      expect(order).toEqual(blocker ? ['dialog', 'blocker', 'dialog'] : ['dialog', 'dialog']);
      expect(dialog.querySelector('h2')?.textContent).toBe('Reopened decision');
      expect(dialog.matches(':modal')).toBe(true);
      expect(el.open).toBe(true);
      await expect
        .poll(() => closed)
        .toEqual([{ openingId: 1, reason: 'method', phase: 'completion' }]);
    },
  );

  it.each(['property', 'attribute'] as const)(
    'S15 S19 S25 cancels a reopen when the host clears the %s during dismissal',
    async (source) => {
      cleanup();
      const el = await mountDialog();
      const panel = internalDialog(el);
      const opened = vi.fn();
      const closed = vi.fn();
      el.addEventListener('ki-open', opened);
      el.addEventListener('ki-close', closed);
      await el.show();
      panel.addEventListener(
        'beforetoggle',
        () => {
          if (source === 'property') {
            el.open = true;
            el.open = false;
          } else {
            el.setAttribute('open', '');
            el.removeAttribute('open');
          }
        },
        { once: true },
      );
      panel.close();
      await expect.poll(() => closed.mock.calls.length).toBe(1);
      expect((closed.mock.calls[0]?.[0] as KiCloseEvent).detail.openingId).toBe(1);
      expect(opened).toHaveBeenCalledTimes(1);
      expect(el.open).toBe(false);
      expect(panel.matches(':modal')).toBe(false);
    },
  );

  it('S25 accepts a show-modal command after native close and before completion', async () => {
    cleanup();
    const el = await mountDialog({ id: 'confirm' });
    const dialog = internalDialog(el);
    const invoker = document.createElement('ki-button');
    invoker.setAttribute('commandfor', el.id);
    invoker.setAttribute('command', 'show-modal');
    invoker.textContent = 'Open confirmation';
    document.body.prepend(invoker);
    const trigger = page.getByRole('button', { name: 'Open confirmation' });
    const lifecycle: string[] = [];
    el.addEventListener('ki-open', () => lifecycle.push('open'));
    el.addEventListener('ki-close', () => lifecycle.push('close'));

    await trigger.click();
    await expect.poll(() => lifecycle).toEqual(['open']);
    dialog.close();
    expect(internalDialog(el).matches(':modal')).toBe(false);
    expect(lifecycle).toEqual(['open']);
    (trigger.element() as HTMLButtonElement).click();

    await expect.poll(() => lifecycle).toEqual(['open', 'close', 'open']);
    await expect.element(page.getByRole('dialog', { name: 'Delete account?' })).toBeVisible();
    await el.close();
  });

  it('S25 coalesces reentrant close and show-modal commands before applying visibility', async () => {
    cleanup();
    const el = await mountDialog();
    const dialog = internalDialog(el);
    const opened: number[] = [];
    const closed: KiCloseEvent['detail'][] = [];
    el.addEventListener('ki-open', (event) => {
      opened.push((event as KiOpenEvent).detail.openingId);
    });
    el.addEventListener('ki-close', (event) => {
      closed.push((event as KiCloseEvent).detail);
    });
    dialog.addEventListener(
      'beforetoggle',
      () => {
        for (const command of ['close', 'show-modal']) {
          el.dispatchEvent(Object.assign(new Event('command', { cancelable: true }), { command }));
        }
      },
      { once: true },
    );

    await el.show();
    expect(opened).toEqual([1]);
    expect(el.open && dialog.matches(':modal')).toBe(true);
    expect(closed).toEqual([]);
    await el.close();
  });

  it.each(['host', 'native'] as const)(
    'S19 S25 reconciles the autofocus close and reopen through %s',
    async (path) => {
      cleanup();
      const el = await mountDialog({}, document.body, '<button autofocus>Stay</button>');
      const button = requireEl(el, 'button');
      const events: [string, number][] = [];
      el.addEventListener('ki-open', (event) => {
        events.push(['open', (event as KiOpenEvent).detail.openingId]);
      });
      el.addEventListener('ki-close', (event) => {
        events.push(['close', (event as KiCloseEvent).detail.openingId]);
      });
      button.addEventListener(
        'focus',
        () => {
          if (path === 'native') internalDialog(el).close();
          else el.open = false;
          el.open = true;
        },
        { once: true },
      );

      await el.show();

      await expect
        .poll(() => events)
        .toEqual(
          path === 'native'
            ? [
                ['open', 1],
                ['close', 1],
                ['open', 2],
              ]
            : [['open', 1]],
        );
      expect(internalDialog(el).matches(':modal')).toBe(true);
      expect(activeElementDeep()).toBe(button);
    },
  );

  it('S8 S19 discards the invoker of a command canceled before its render', async () => {
    cleanup();
    const el = await mountDialog();
    const a = document.createElement('button');
    a.textContent = 'Open A';
    const b = document.createElement('button');
    b.textContent = 'Open B';
    document.body.prepend(a, b);

    a.focus();
    el.heading = 'Decision A';
    const command = Object.assign(new Event('command', { cancelable: true }), {
      command: 'show-modal',
      source: a,
    });
    el.dispatchEvent(command);
    expect(el.open).toBe(true);
    expect(internalDialog(el).open).toBe(false);
    const canceled = el.close();

    b.focus();
    el.heading = 'Decision B';
    const shown = el.show();
    await Promise.all([canceled, shown]);
    expect(internalDialog(el).matches(':modal')).toBe(true);
    const closed = new Promise((resolve) => {
      el.addEventListener('ki-close', resolve, { once: true });
    });
    await el.close();
    await closed;
    expect(activeElementDeep()).toBe(b);
  });

  it('S15 a dialog closed while out of the document is closed when it returns without a dismissal', async () => {
    cleanup();
    const el = await mountDialog();
    const events: CloseReason[] = [];
    el.addEventListener('ki-close', (event) => {
      events.push((event as KiCloseEvent).detail.reason);
    });
    await openDialog(el);

    el.remove();
    await el.close();
    document.body.append(el);

    await waitFor(() => !internalDialog(el).open, 'dialog closed while detached is not shown');
    expect(events).toEqual([]);
    expect(el.open).toBe(false);
  });

  it.each([false, true])(
    'S8 S15 S19 S25 keeps Escape accepted across a move (newer show: %s)',
    async (reopen) => {
      cleanup();
      const el = await mountDialog();
      const opened = vi.fn<(event: Event) => void>();
      const closed = vi.fn<(event: Event) => void>();
      el.addEventListener('ki-open', opened);
      el.addEventListener('ki-close', closed);
      await openDialog(el);
      const dialog = internalDialog(el);

      // Trigger native Escape synchronously so the move precedes the close
      // event and the exit transition's settlement.
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      expect(el.open).toBe(false);
      const next = reopen ? el.show() : undefined;
      moveToNewParent(el);
      await next;
      await expect.poll(() => dialog.matches(':modal')).toBe(reopen);
      await expect.poll(() => opened.mock.calls.length).toBe(reopen ? 2 : 1);
      expect(el.open).toBe(reopen);
      expect(opened.mock.calls.map(([event]) => (event as KiOpenEvent).detail.openingId)).toEqual(
        reopen ? [1, 2] : [1],
      );
      expect(closed.mock.calls.map(([event]) => (event as KiCloseEvent).detail)).toEqual([
        { reason: 'escape', phase: 'completion', openingId: 1 },
      ]);
    },
  );

  it.each(['method', 'property'] as const)(
    'S15 S19 S25 completes a %s close requested immediately before a move',
    async (source) => {
      cleanup();
      const el = await mountDialog();
      const opened = vi.fn<(event: Event) => void>();
      const closed = vi.fn<(event: Event) => void>();
      el.addEventListener('ki-open', opened);
      el.addEventListener('ki-close', closed);
      await openDialog(el);

      let settled: Promise<void> | undefined;
      if (source === 'method') settled = el.close();
      else el.open = false;
      moveToNewParent(el);
      await settled;

      await expect.poll(() => internalDialog(el).matches(':modal')).toBe(false);
      expect(el.open).toBe(false);
      expect(opened).toHaveBeenCalledTimes(1);
      expect(closed.mock.calls.map(([event]) => (event as KiCloseEvent).detail)).toEqual([
        { reason: 'method', phase: 'completion', openingId: 1 },
      ]);
    },
  );

  it('S6 opening from the keyboard follows focus-entry priority with visible focus', async () => {
    cleanup();
    const opener = document.createElement('button');
    opener.textContent = 'Delete account';
    document.body.append(opener);
    const withAutofocus = await mountDialog(
      {},
      document.body,
      '<ki-button autofocus>Keep account</ki-button><button type="button">Delete</button>',
    );
    opener.addEventListener('click', () => {
      void withAutofocus.show();
    });

    const keep = requireEl(withAutofocus, '[autofocus]');
    await waitFor(
      () => Boolean(keep.shadowRoot?.querySelector('button')),
      'autofocus action rendered',
    );
    opener.focus();
    await userEvent.keyboard('{Enter}');
    const keepButton = page.getByRole('button', { name: 'Keep account' });
    await expect.poll(() => activeElementDeep()).toBe(keepButton.element());
    const ring = getComputedStyle(keepButton.element());
    expect(keepButton.element().matches(':focus-visible')).toBe(true);
    expect(ring.outlineStyle).toBe('solid');
    expect(parseFloat(ring.outlineWidth)).toBeGreaterThan(0);
    expect(ring.outlineColor).not.toBe('rgba(0, 0, 0, 0)');
    await withAutofocus.close();

    const firstFocusable = await mountDialog(
      {},
      document.body,
      '<p>Review this decision.</p><button type="button">First action</button>',
    );
    await openDialog(firstFocusable);
    expect(activeElementDeep()).toBe(firstFocusable.querySelector('button'));
    await firstFocusable.close();

    const noFocusable = await mountDialog({}, document.body, '<p>No actions yet.</p>');
    await openDialog(noFocusable);
    const surface = internalDialog(noFocusable);
    expect(activeElementDeep()).toBe(surface);
    // Visible focus is a 3px spread-only ring composited onto the resting
    // elevation (the retired 2px opaque outline pair is gone).
    await waitFor(
      () => getComputedStyle(surface).boxShadow.includes('0px 0px 0px 3px'),
      'focus-visible surface shows its 3px focus ring',
    );
  });

  // A candidate that cannot take focus must never win the entry: focusing it is
  // a no-op that strands the dialog with nothing focused.
  it('S6 S19 waits one frame for a slotted autofocus control before announcing the opening', async () => {
    cleanup();
    const el = await mountDialog({ fullscreen: 'always' }, document.body, '<div autofocus></div>');
    const surface = internalDialog(el);
    const shadow = requireEl(el, '[autofocus]').attachShadow({ mode: 'open' });
    const button = document.createElement('button');
    button.textContent = 'Keep draft';
    surface.addEventListener(
      'beforetoggle',
      () => {
        requestAnimationFrame(() => {
          shadow.append(button);
        });
      },
      { once: true },
    );
    const focusAtOpen: (Element | null)[] = [];
    el.addEventListener('ki-open', () => {
      focusAtOpen.push(activeElementDeep());
    });

    await el.show();
    expect(focusAtOpen).toEqual([button]);
    expect(activeElementDeep()).toBe(button);
    await el.close();
  });

  it('S6 S19 leaves focus where a ki-open listener placed it', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      '<button id="initial" autofocus>Initial action</button><input id="chosen" aria-label="Chosen field">',
    );
    const initial = requireEl(el, '#initial');
    const chosen = requireEl(el, '#chosen');
    let focusedAtOpen: Element | null = null;
    el.addEventListener(
      'ki-open',
      () => {
        focusedAtOpen = activeElementDeep();
        chosen.focus();
      },
      { once: true },
    );

    await openDialog(el);
    expect(focusedAtOpen).toBe(initial);
    expect(activeElementDeep()).toBe(chosen);
    await el.close();
  });

  it('S6 S15 S19 S25 settles delayed entry focus before reconciling a requested close', async () => {
    cleanup();
    const el = await mountDialog({ fullscreen: 'always' }, document.body, '<div autofocus></div>');
    const surface = internalDialog(el);
    const shadow = requireEl(el, '[autofocus]').attachShadow({ mode: 'open' });
    const button = document.createElement('button');
    button.textContent = 'Keep draft';
    const events: unknown[] = [];

    surface.addEventListener(
      'beforetoggle',
      () => {
        queueMicrotask(() => {
          el.open = false;
        });
        requestAnimationFrame(() => {
          shadow.append(button);
        });
      },
      { once: true },
    );
    el.addEventListener('ki-open', (event) => {
      events.push([
        'open',
        (event as KiOpenEvent).detail.openingId,
        activeElementDeep(),
        surface.open,
      ]);
    });
    el.addEventListener('ki-close', (event) => {
      events.push(['close', (event as KiCloseEvent).detail.openingId, surface.open]);
    });

    await el.show();
    expect(events).toEqual([
      ['open', 1, button, true],
      ['close', 1, false],
    ]);
  });

  it('S6 entry focus skips controls that cannot take focus and lands on the first real action', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      `<input type="hidden" name="token" value="t" />
       <button type="button" hidden>Hidden</button>
       <button type="button" disabled>Disabled</button>
       <button type="button" tabindex="-1">Skipped</button>
       <div><button type="button" id="first-real">Keep account</button></div>
       <button slot="footer" type="button">Delete</button>`,
    );

    await openDialog(el);

    expect(activeElementDeep()).toBe(requireEl(el, '#first-real'));
    await el.close();
  });

  // Review round 1 (Critical): the CANONICAL footer is ki-button (shadow
  // delegatesFocus, no host tabindex) wrapped in a container — the shape every
  // story/harness uses. Entry focus must reach the autofocus action, and Tab
  // must keep the actions keyboard-reachable (never hijacked to the surface).
  it('S6/S7 makes ki-button footer actions focusable and keyboard-reachable', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      `<p>This permanently deletes your account.</p>
       <div slot="footer">
         <ki-button id="cancel">Cancel</ki-button>
         <ki-button id="confirm" autofocus>Delete</ki-button>
       </div>`,
    );
    // Wait for the slotted ki-buttons to hydrate (shadow + inner control)
    // before opening — in real usage the actions exist before the dialog opens.
    await waitFor(
      () => Boolean(el.querySelector('#confirm')?.shadowRoot?.querySelector('button')),
      'ki-button actions hydrated',
    );
    await openDialog(el);

    // Entry focus lands inside the autofocus ki-button (delegatesFocus → its
    // internal native button in the ki-button shadow), NOT on the bare dialog
    // surface. The focused node lives in a slotted child's shadow, so we check
    // containment against the ki-button host, not the internal <dialog>.
    const confirm = requireEl(el, '#confirm');
    const cancel = requireEl(el, '#cancel');
    const inAction = (node: Element | null): boolean =>
      node !== null &&
      (confirm.shadowRoot?.contains(node) === true || cancel.shadowRoot?.contains(node) === true);

    // Let entry focus settle (native showModal auto-focus + the deferred
    // slotted-content focus assist resolve across a frame).
    await waitFor(
      () => Boolean(confirm.shadowRoot?.contains(activeElementDeep())),
      'entry focus reaches the autofocus ki-button',
    );
    expect(activeElementDeep()).not.toBe(internalDialog(el));
    expect(confirm.shadowRoot?.contains(activeElementDeep())).toBe(true);

    // Tab reaches the other action; focus never gets stuck on the surface.
    await userEvent.keyboard('{Tab}');
    expect(activeElementDeep()).not.toBe(internalDialog(el));
    expect(inAction(activeElementDeep())).toBe(true);

    await el.close();
  });

  // ki-alert renders its dismiss button in a shadow root that does NOT
  // delegate focus, so focusing the host is a no-op: the wrap has to land on
  // the control itself or the dismiss button is unreachable after leaving it.
  it('S7 Tab wraps back to a slotted control whose host does not delegate focus', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      `<ki-alert dismissible heading="Heads up">Note</ki-alert>
       <button slot="footer" type="button" tabindex="0">Cancel</button>
       <button slot="footer" type="button" tabindex="0">Delete</button>`,
    );
    const alert = requireEl(el, 'ki-alert');
    await waitFor(
      () => Boolean(alert.shadowRoot?.querySelector('[part="dismiss"]')),
      'ki-alert hydrated its dismiss control',
    );
    await openDialog(el);
    const dismiss = alert.shadowRoot?.querySelector('[part="dismiss"]');
    await expect.poll(() => activeElementDeep()).toBe(dismiss);

    await userEvent.keyboard('{Tab}');
    await expect.poll(() => activeElementDeep()).toBe(footerButton(el, 'Cancel'));
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => activeElementDeep()).toBe(footerButton(el, 'Delete'));
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => activeElementDeep()).toBe(dismiss);

    await el.close();
  });

  async function tabTo(target: Element, backward = false): Promise<void> {
    await userEvent.tab({ shift: backward });
    await expect.poll(() => activeElementDeep()).toBe(target);
  }

  async function withNativeDialog<T>(
    host: HTMLElement,
    observe: (after: HTMLElement) => T | Promise<T>,
  ): Promise<T> {
    const native = document.createElement('dialog');
    const content = [...host.childNodes];
    const before = document.createElement('button');
    const after = document.createElement('button');
    native.append(...content);
    // Keep the modeless reference from wrapping through the browser chrome.
    document.body.append(before, native, after);
    try {
      native.show();
      return await observe(after);
    } finally {
      native.close();
      host.append(...content);
      before.remove();
      native.remove();
      after.remove();
    }
  }

  async function nativeTabOrder(
    host: HTMLElement,
    first: HTMLElement,
    stops: readonly Element[],
    engineDependent?: Element,
  ): Promise<Element[]> {
    return withNativeDialog(host, async (after) => {
      first.focus();
      const observed: Element[] = [];
      for (let step = 0; step < 20 && observed.length < stops.length; step++) {
        await userEvent.tab();
        const active = activeElementDeep();
        if (active && stops.includes(active) && !observed.includes(active)) observed.push(active);
        if (active === after) break;
      }
      expect(observed).toEqual(
        expect.arrayContaining(stops.filter((stop) => stop !== engineDependent)),
      );
      return observed;
    });
  }

  it.each(['render', 'cancel'] as const)(
    'S7 S25 keeps later dialogs behind a deferred presentation until %s',
    async (settlement) => {
      cleanup();
      const a = await mountDialog();
      const b = await mountDialog();
      const c = await mountDialog(
        {},
        document.body,
        '<button tabindex="0">First</button><button tabindex="0">Last</button>',
      );
      const order: string[] = [];
      const duringB: boolean[] = [];
      a.addEventListener('ki-open', () => {
        order.push('A');
        b.heading = 'Updated decision B';
        void b.show();
        void c.show();
        if (settlement === 'cancel') {
          queueMicrotask(() => {
            duringB.push(b.open, internalDialog(b).open, internalDialog(c).open);
            void b.close();
          });
        }
      });
      b.addEventListener('ki-open', () => {
        order.push('B');
        expect(internalDialog(b).querySelector('h2')?.textContent).toBe('Updated decision B');
      });
      c.addEventListener('ki-open', () => order.push('C'));

      await a.show();
      await expect
        .poll(() => order)
        .toEqual(settlement === 'render' ? ['A', 'B', 'C'] : ['A', 'C']);
      if (settlement === 'cancel') {
        expect(duringB).toEqual([true, false, false]);
        expect(b.open).toBe(false);
      }
      const first = requireEl(c, 'button:first-child');
      const last = requireEl(c, 'button:last-child');
      last.focus();
      await tabTo(first);
      await tabTo(last, true);
    },
  );

  it.each(['autofocus', 'beforetoggle'] as const)(
    'S7 S25 presents a dialog requested during another modal’s %s on top and wraps both ways',
    async (reentry) => {
      cleanup();
      const outer = await mountDialog(
        {},
        document.body,
        '<button tabindex="0" autofocus>Open details</button><button tabindex="0">Finish</button>',
      );
      const inner = await mountDialog(
        {},
        outer,
        '<button tabindex="0">First</button><button tabindex="0">Last</button>',
      );
      const order: string[] = [];
      outer.addEventListener('ki-open', (event) => {
        if (event.target === outer) order.push('outer');
      });
      inner.addEventListener('ki-open', () => order.push('inner'));
      const duringPresentation = () => void inner.show();
      if (reentry === 'autofocus') {
        requireEl(outer, 'button').addEventListener('focus', duringPresentation, { once: true });
      } else {
        internalDialog(outer).addEventListener('beforetoggle', duringPresentation, { once: true });
      }

      await outer.show();
      await expect.poll(() => internalDialog(inner).matches(':modal')).toBe(true);
      expect(order).toEqual(['outer', 'inner']);
      const first = requireEl(inner, 'button:first-child');
      const last = requireEl(inner, 'button:last-child');
      last.focus();
      await tabTo(first);
      await tabTo(last, true);

      await inner.close();
      const opener = requireEl(outer, 'button:first-child');
      const finish = requireEl(outer, 'button:nth-of-type(2)');
      finish.focus();
      await tabTo(opener);
      await tabTo(finish, true);
    },
  );

  it.each([true, false])(
    'S7 wraps across an inline SVG link (link first: %s)',
    async (linkFirst) => {
      cleanup();
      const diagram = `<svg viewBox="0 0 80 20" width="80" height="20">
      <a href="#details" tabindex="0"><text x="0" y="15">Details</text></a>
    </svg>`;
      const action = '<button tabindex="0">Continue</button>';
      const el = await mountDialog(
        {},
        document.body,
        linkFirst ? diagram + action : action + diagram,
      );
      const link = el.querySelector<SVGAElement>('svg a');
      if (!link) throw new Error('Missing SVG link');
      const button = requireEl(el, 'button');
      const [first, last] = linkFirst ? [link, button] : [button, link];
      await openDialog(el);

      last.focus();
      await tabTo(first);
      await tabTo(last);
      await tabTo(first);
      await tabTo(last, true);
      await tabTo(first, true);
      await tabTo(last, true);
    },
  );

  it('S6 S7 keeps a heading-only panel focused on Tab and Shift+Tab', async () => {
    cleanup();
    const el = await mountDialog({}, document.body, '');
    await openDialog(el);
    const panel = internalDialog(el);
    const prevented: boolean[] = [];
    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') prevented.push(event.defaultPrevented);
    });
    await tabTo(panel);
    await tabTo(panel, true);
    expect(prevented).toEqual([true, true]);
  });

  it('S7 S21 traverses a sequentially focusable container and its own action', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      '<div id="group" tabindex="0"><button tabindex="0">Continue</button></div>',
    );
    await openDialog(el);
    const group = requireEl(el, '#group');
    const button = requireEl(group, 'button');

    group.focus();
    await tabTo(button);
    await tabTo(group);
    await tabTo(button, true);
    await tabTo(group, true);
  });

  it('S21 wraps backward when the focused container contains the first stop', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      '<div id="group" tabindex="-1"><button tabindex="1">First</button></div><button id="last" tabindex="2">Last</button>',
    );
    await openDialog(el);
    requireEl(el, '#group').focus();
    await tabTo(requireEl(el, '#last'), true);
  });

  it('S7 S21 continues in document order from a programmatically focused group', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      '<button id="cancel">Cancel</button><div id="group" tabindex="-1"><button id="review">Review</button><button>Save</button></div>',
    );
    await openDialog(el);
    const group = requireEl(el, '#group');
    group.focus();
    await tabTo(requireEl(el, '#review'));
    group.focus();
    await tabTo(requireEl(el, '#cancel'), true);
  });

  it('S7 S21 traverses the rendered body and footer when the footer comes first in markup', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      `<button id="save" slot="footer">Save</button>
       <button id="review">Review</button>
       <p id="summary" tabindex="-1">Summary</p>`,
    );
    await openDialog(el);
    const summary = requireEl(el, '#summary');
    summary.focus();
    await tabTo(requireEl(el, '#save'));
    summary.focus();
    await tabTo(requireEl(el, '#review'), true);
  });

  it('S21 wraps around the tabindex order in both directions', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      `
      <button id="last" tabindex="0">Last</button>
      <button id="second" tabindex="2">Second</button>
      <button id="first" tabindex="1">First</button>
    `,
    );
    const first = requireEl(el, '#first');
    const second = requireEl(el, '#second');
    const last = requireEl(el, '#last');
    await openDialog(el);
    last.focus();
    await tabTo(first);
    await tabTo(second);
    await tabTo(last);
    await tabTo(first);
    await tabTo(last, true);
    await tabTo(second, true);
    await tabTo(first, true);
    await tabTo(last, true);
  });

  it('S22 visits all controls across nested open shadow roots in both directions', async () => {
    cleanup();
    const el = await mountDialog({}, document.body, '<div id="outer"></div>');
    const outer = requireEl(el, '#outer').attachShadow({ mode: 'open' });
    outer.innerHTML = '<button tabindex="0">First</button><div id="inner"></div>';
    const inner = requireEl(outer, '#inner').attachShadow({ mode: 'open' });
    inner.innerHTML = '<button tabindex="0">Middle</button><button tabindex="0">Last</button>';
    const first = requireEl(outer, 'button');
    const middle = requireEl(inner, 'button:first-child');
    const last = requireEl(inner, 'button:last-child');
    await openDialog(el);
    last.focus();
    await tabTo(first);
    await tabTo(middle);
    await tabTo(last);
    await tabTo(first);
    await tabTo(last, true);
    await tabTo(middle, true);
    await tabTo(first, true);
    await tabTo(last, true);
  });

  async function nativePlayerHasInternalStops(player: HTMLMediaElement): Promise<boolean> {
    const holder = document.createElement('div');
    const before = document.createElement('input');
    const after = document.createElement('input');
    const reference = player.cloneNode() as HTMLMediaElement;
    reference.tabIndex = 0;
    holder.append(before, reference, after);
    return withNativeDialog(holder, async () => {
      await waitFor(
        () => reference.readyState >= HTMLMediaElement.HAVE_METADATA,
        'native reference',
      );
      const internalStops = [];
      for (const [start, backward] of [
        [before, false],
        [after, true],
      ] as const) {
        start.focus();
        await tabTo(reference, backward);
        await userEvent.tab({ shift: backward });
        internalStops.push(activeElementDeep() === reference);
      }
      return internalStops.some(Boolean);
    });
  }

  async function traverseMediaControls(
    player: HTMLMediaElement,
    backward: boolean,
    hasInternalStops: boolean,
  ): Promise<void> {
    const focusedControl = (nodes: Awaited<ReturnType<typeof browserCommands.accessibilityTree>>) =>
      nodes?.find(({ focused, role }) => focused && /^(button|slider|toggleButton)$/u.test(role));
    const tree = await browserCommands.accessibilityTree();
    const entry = focusedControl(tree);
    let visitedControl = false;

    for (let step = 0; step < 20 && activeElementDeep() === player; step++) {
      if (!visitedControl && tree && step > 0) {
        const control = focusedControl(await browserCommands.accessibilityTree());
        visitedControl = Boolean(
          control && (control.name !== entry?.name || control.role !== entry.role),
        );
      } else if (!visitedControl && !tree && step > 0) {
        // Firefox and WebKit do not expose focused UA shadow nodes to the
        // harness. A keyboard-operated play or seek is the observable witness.
        player.pause();
        player.currentTime = 0;
        await userEvent.keyboard('{ArrowRight}');
        if (player.currentTime === 0) await userEvent.keyboard(' ');
        // Backwards, the first control of a WebKit video is full screen, which
        // takes everything else out of the Tab order until it is left.
        await new Promise((resolve) => setTimeout(resolve, 50));
        const enteredFullscreen = document.fullscreenElement === player;
        if (enteredFullscreen) {
          await document.exitFullscreen();
          await expect.poll(() => document.fullscreenElement).toBeNull();
        }
        visitedControl = enteredFullscreen || !player.paused || player.currentTime > 0;
        player.pause();
      }
      await userEvent.tab({ shift: backward });
    }
    // Some native players expose only their host stop. Compare with the
    // same player outside the Kimen modal before requiring an internal stop.
    if (tree || hasInternalStops) {
      expect(visitedControl, 'Tab reaches an operable native media control').toBe(true);
    }
  }

  it.each(['audio', 'video'] as const)(
    'S23 traverses native %s controls on either edge in both directions',
    async (tag) => {
      const source = new URL(
        '../src/components/ki-audio/fixtures/three-tones.wav',
        import.meta.url,
      );
      for (const leading of [true, false]) {
        cleanup();
        const playerMarkup = `<${tag} src="${source.href}" controls tabindex="0" style="width: 320px"></${tag}>`;
        const actionMarkup = '<button tabindex="0">Details</button>';
        const el = await mountDialog(
          {},
          document.body,
          leading ? playerMarkup + actionMarkup : actionMarkup + playerMarkup,
        );
        const player = el.querySelector(tag);
        if (!player) throw new Error('Missing native player');
        const action = requireEl(el, 'button');
        await waitFor(
          () => player.readyState >= HTMLMediaElement.HAVE_METADATA,
          'native media controls have loaded',
        );
        const nativeEntries = await withNativeDialog(el, async () => {
          const entries: boolean[] = [];
          for (const backward of [false, true]) {
            action.focus();
            await userEvent.tab({ shift: backward });
            entries.push(activeElementDeep() === player);
          }
          return entries;
        });
        const hasInternalStops = await nativePlayerHasInternalStops(player);
        await openDialog(el);

        for (const [direction, backward] of [false, true].entries()) {
          action.focus();
          let defaultTab = false;
          const observeTab = (event: KeyboardEvent) => {
            if (event.key !== 'Tab') return;
            defaultTab = !event.defaultPrevented && activeElementDeep() === action;
            action.removeEventListener('keydown', observeTab);
          };
          action.addEventListener('keydown', observeTab);
          await tabTo(player, backward);
          expect(defaultTab).toBe(nativeEntries[direction]);
          await traverseMediaControls(player, backward, hasInternalStops);
          expect(activeElementDeep()).toBe(action);
        }
        await el.close();
      }
    },
  );

  it('S21 S23 follows both directions of the sequential order around a leading player', async () => {
    cleanup();
    const source = new URL('../src/components/ki-audio/fixtures/three-tones.wav', import.meta.url);
    const el = await mountDialog(
      {},
      document.body,
      `<button id="details" tabindex="0">Details</button>
       <audio src="${source.href}" controls tabindex="1"></audio>
       <button id="continue" tabindex="2">Continue</button>`,
    );
    const player = el.querySelector('audio');
    if (!player) throw new Error('Missing native player');
    const details = requireEl(el, '#details');
    const next = requireEl(el, '#continue');
    const hasInternalStops = await nativePlayerHasInternalStops(player);
    await openDialog(el);
    await waitFor(() => player.readyState >= HTMLMediaElement.HAVE_METADATA, 'player has loaded');

    const temporaryStops: Element[] = [];
    const observeStops = new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes)
          if (node instanceof Element && node.matches('[data-focus-boundary]')) {
            temporaryStops.push(node);
          }
    });
    observeStops.observe(el, { childList: true, subtree: true });
    observeStops.observe(internalDialog(el), { childList: true, subtree: true });
    details.focus();
    try {
      await tabTo(player);
      await traverseMediaControls(player, false, hasInternalStops);
      expect(activeElementDeep()).toBe(next);
      await tabTo(details);
      await tabTo(next, true);
      await tabTo(player, true);
      await traverseMediaControls(player, true, hasInternalStops);
      expect(activeElementDeep()).toBe(details);
      expect(temporaryStops).toEqual([]);
    } finally {
      observeStops.disconnect();
    }
    await el.close();
  });

  it.each([false, true])(
    'S21 S23 wraps out of a positive-priority media edge (backward: %s)',
    async (backward) => {
      cleanup();
      const source = new URL(
        '../src/components/ki-audio/fixtures/three-tones.wav',
        import.meta.url,
      );
      const el = await mountDialog(
        {},
        document.body,
        `<audio src="${source.href}" controls tabindex="${backward ? '1' : '2'}"></audio>
         <button tabindex="${backward ? '2' : '1'}">Details</button>`,
      );
      const player = el.querySelector('audio');
      if (!player) throw new Error('Missing native player');
      const action = requireEl(el, 'button');
      const hasInternalStops = await nativePlayerHasInternalStops(player);
      await openDialog(el);
      await waitFor(() => player.readyState >= HTMLMediaElement.HAVE_METADATA, 'player has loaded');
      action.focus();
      await tabTo(player, backward);
      await traverseMediaControls(player, backward, hasInternalStops);
      await expect.poll(() => activeElementDeep()).toBe(action);
    },
  );

  it('S23 S24 traverses an interior player beside a separated image-map link', async () => {
    cleanup();
    const source = new URL('../src/components/ki-audio/fixtures/three-tones.wav', import.meta.url);
    const el = await mountDialog(
      {},
      document.body,
      `
      <button tabindex="0">Start</button>
      <img alt="Venue map" width="64" height="64" usemap="#venue"
        src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAJklEQVR42mNIKFmBFblFtGBFDKMaaKKhZ84RrMjEKQUrGtVAEw0AykRZEK3RLr0AAAAASUVORK5CYII=">
      <audio src="${source.href}" controls tabindex="0"></audio>
      <button tabindex="0">End</button>
      <map name="venue">
        <area alt="Hall" shape="rect" coords="0,0,64,64" href="#hall" tabindex="0">
      </map>`,
    );
    const player = el.querySelector('audio');
    if (!player) throw new Error('Missing native player');
    const start = requireEl(el, 'button:first-child');
    const end = requireEl(el, 'button:nth-of-type(2)');
    const area = requireEl(el, 'area');
    await el.querySelector('img')?.decode();
    await waitFor(() => player.readyState >= HTMLMediaElement.HAVE_METADATA, 'player has loaded');
    const order = await nativeTabOrder(el, start, [player, area, end]);
    const hasInternalStops = await nativePlayerHasInternalStops(player);
    await openDialog(el);

    for (const backward of [false, true]) {
      start.focus();
      const targets = backward ? [...order].reverse() : order;
      for (const target of [...targets, start]) {
        if (activeElementDeep() === player) {
          await traverseMediaControls(player, backward, hasInternalStops);
          expect(activeElementDeep()).toBe(target);
        } else {
          await tabTo(target, backward);
        }
      }
    }
    await el.close();
  });

  it.each(['light', 'shadow'] as const)(
    'S24 follows native order when a button separates an image from its map in %s DOM',
    async (tree) => {
      cleanup();
      const el = await mountDialog(
        {},
        document.body,
        '<button tabindex="0">Venue</button><div id="map-host"></div>',
      );
      const container = requireEl(el, '#map-host');
      let root: HTMLElement | ShadowRoot = container;
      if (tree === 'shadow') {
        const outer = container.attachShadow({ mode: 'open' });
        const mapHost = document.createElement('div');
        outer.append(mapHost);
        root = mapHost.attachShadow({ mode: 'open' });
      }
      root.innerHTML = `
      <img alt="Venue map" width="64" height="64" usemap="#venue"
        src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAJklEQVR42mNIKFmBFblFtGBFDKMaaKKhZ84RrMjEKQUrGtVAEw0AykRZEK3RLr0AAAAASUVORK5CYII=">
      <button tabindex="0">Open venue details</button>
      <map name="venue">
        <area alt="Hall" shape="rect" coords="0,0,64,64" href="#hall" tabindex="0">
      </map>`;
      await root.querySelector('img')?.decode();
      const area = requireEl(root, 'area');
      const button = requireEl(el, 'button');
      const details = requireEl(root, 'button');
      // Check whether the native map can take focus in its own tree. Use a
      // light DOM reference for order because native traversal can stall at
      // a mapped image that is inside nested shadow roots.
      const takesFocus = await withNativeDialog(el, () => {
        area.focus();
        return activeElementDeep() === area;
      });
      const reference = document.createElement('div');
      const children = [...root.childNodes];
      container.replaceWith(reference);
      reference.append(...children);
      const order = await nativeTabOrder(el, button, [area, details]);
      root.append(...children);
      reference.replaceWith(container);
      if (tree === 'light') expect(takesFocus).toBe(true);
      await openDialog(el);
      button.focus();
      const available = order.filter((target) => takesFocus || target !== area);
      for (const target of available) await tabTo(target);
      await tabTo(button);
      for (const target of [...available].reverse()) await tabTo(target, true);
      await tabTo(button, true);
    },
  );

  // ki-video keeps its play button mounted after it yields to the native
  // player (the button fades out and hides). The trap went on counting that
  // hidden button as the video's focus stop: a wrap onto it focused nothing,
  // and Tab stopped advancing at whichever end of the dialog the video sat.
  // Once the facade has yielded, the stop is the native player itself.
  it('S7 Tab wraps onto the native player of a ki-video that leads the dialog', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      `<ki-video label="Play the tour"><video muted playsinline width="320" height="180"></video></ki-video>
       <button slot="footer" type="button">Cancel</button>
       <button slot="footer" type="button">Delete</button>`,
    );
    const video = requireEl(el, 'ki-video');
    await waitFor(
      () => Boolean(video.shadowRoot?.querySelector('[part="play"]')),
      'ki-video hydrated its play control',
    );
    await openDialog(el);
    const play = video.shadowRoot?.querySelector('[part="play"]');
    const player = requireEl(el, 'video');

    // Before activation the play control is the stop the wrap lands on.
    footerButton(el, 'Delete').focus();
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => activeElementDeep()).toBe(play);

    await userEvent.keyboard('{Enter}');
    await expect.poll(() => activeElementDeep()).toBe(player);
    footerButton(el, 'Delete').focus();
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => activeElementDeep()).toBe(player);

    // A native player holds Tab stops of its own (its controls) while
    // document.activeElement stays the media element, so the dialog must not
    // take a Tab pressed there: wrapping would skip those controls.
    const tab = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      composed: true,
      key: 'Tab',
      shiftKey: true,
    });
    player.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(false);

    await el.close();
  });

  it('S7 Shift+Tab wraps onto the native player of a ki-video that closes the dialog', async () => {
    cleanup();
    const el = await mountDialog(
      {},
      document.body,
      `<button type="button">Details</button>
       <ki-video label="Play the tour"><video muted playsinline width="320" height="180"></video></ki-video>`,
    );
    const video = requireEl(el, 'ki-video');
    await waitFor(
      () => Boolean(video.shadowRoot?.querySelector('[part="play"]')),
      'ki-video hydrated its play control',
    );
    await openDialog(el);
    const details = requireEl(el, 'button');
    const player = requireEl(el, 'video');

    await userEvent.click(requireEl(video.shadowRoot ?? video, '[part="play"]'));
    await waitFor(() => player.hasAttribute('controls'), 'the facade yielded to the player');
    details.focus();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await expect.poll(() => activeElementDeep()).toBe(player);

    const tab = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      composed: true,
      key: 'Tab',
    });
    player.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(false);

    await el.close();
  });

  it('S7 Tab and Shift+Tab wrap between Close and Delete in a fullscreen dialog', async () => {
    cleanup();
    const behind = document.createElement('button');
    behind.textContent = 'Background action';
    document.body.append(behind);
    const el = await mountDialog(
      { fullscreen: 'always' },
      document.body,
      '<button slot="footer" type="button" tabindex="0">Delete</button>',
    );
    await openDialog(el);
    const close = page.getByRole('button', { name: 'Close', exact: true });
    const deleteButton = footerButton(el, 'Delete');

    deleteButton.focus();
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => activeElementDeep()).toBe(close.element());

    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await expect.element(deleteButton).toHaveFocus();
    expect(internalDialog(el).matches(':modal')).toBe(true);
    await el.close();
  });

  it('S8 Escape closes the dialog with reason escape and returns focus to the opener', async () => {
    cleanup();
    const opener = document.createElement('button');
    opener.textContent = 'Delete account';
    document.body.append(opener);
    const el = await mountDialog();
    opener.addEventListener('click', () => {
      void el.show();
    });

    opener.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => el.open, 'dialog opened from keyboard');
    const reasons: CloseReason[] = [];
    el.addEventListener('ki-close', (event) => reasons.push((event as KiCloseEvent).detail.reason));
    const closed = nextClose(el);
    let openOnCancel: boolean | undefined;
    internalDialog(el).addEventListener(
      'cancel',
      () => {
        openOnCancel = el.open || el.hasAttribute('open');
      },
      { once: true },
    );
    await userEvent.keyboard('{Escape}');
    await closed;

    expect(openOnCancel, 'an accepted Escape clears desired visibility immediately').toBe(false);
    await expect
      .element(page.getByRole('dialog', { name: 'Delete account?' }))
      .not.toBeInTheDocument();
    await expect.element(opener).toHaveFocus();
    expect(el.open).toBe(false);
    expect(internalDialog(el).matches(':modal')).toBe(false);
    expect(reasons).toEqual(['escape']);
  });

  it.each(['keyboard', 'native close callback'] as const)(
    'S19 saves the reopened decision once after Escape via %s',
    async (reopen) => {
      cleanup();
      const el = await mountDialog(
        {},
        document.body,
        '<button autofocus slot="footer">Confirm</button>',
      );
      const dialog = internalDialog(el);
      function openerFor(decision: string) {
        const button = document.createElement('button');
        button.textContent = `Open decision ${decision}`;
        document.body.prepend(button);
        button.addEventListener('click', () => {
          el.heading = decision;
          void el.show();
        });
        return button;
      }
      const openerA = openerFor('A');
      const openerB = openerFor('B');
      const opened: number[] = [];
      const closed: KiCloseEvent['detail'][] = [];
      const saves: string[] = [];
      let currentDecision: string | undefined;
      el.addEventListener('ki-open', (event) => {
        if (event.target !== el) return;
        opened.push((event as CustomEvent<{ openingId: number }>).detail.openingId);
        currentDecision = el.heading;
      });
      el.addEventListener('ki-close', (event) => {
        if (event.target !== el) return;
        const detail = (event as KiCloseEvent).detail;
        closed.push(detail);
        if (detail.openingId === opened.at(-1)) currentDecision = undefined;
      });
      const confirm = footerButton(el, 'Confirm');
      confirm.addEventListener('click', () => {
        if (currentDecision) saves.push(currentDecision);
        void el.close();
      });
      const reopenFromB = () => {
        openerB.focus();
        openerB.click();
      };

      openerA.focus();
      await userEvent.keyboard('{Enter}');
      await waitFor(() => dialog.matches(':modal'), 'decision A opened from the keyboard');
      if (reopen === 'native close callback') {
        dialog.addEventListener('close', reopenFromB, { once: true });
      }
      const firstClosed = nextClose(el);
      await userEvent.keyboard('{Escape}');
      if (reopen === 'keyboard') {
        openerB.focus();
        await userEvent.keyboard('{Enter}');
      }
      await firstClosed;

      await expect.poll(() => opened).toHaveLength(2);
      expect(opened[0]).not.toBe(opened[1]);
      expect(closed).toEqual([{ reason: 'escape', openingId: opened[0], phase: 'completion' }]);
      expect(el.open && dialog.matches(':modal')).toBe(true);
      expect(activeElementDeep()).toBe(confirm);
      const secondClosed = nextClose(el);
      await userEvent.keyboard('{Enter}');
      await secondClosed;
      expect(saves).toEqual(['B']);
      expect(closed).toEqual([
        { reason: 'escape', openingId: opened[0], phase: 'completion' },
        { reason: 'method', openingId: opened[1], phase: 'completion' },
      ]);
      expect(document.activeElement).toBe(openerB);
    },
  );

  it.each(['never', 'always'])(
    'S20 exposes a visible description for a %s fullscreen policy and clears it independently',
    async (fullscreen) => {
      cleanup();
      const description = 'This permanently removes the account.';
      const el = await mountDialog({ description, fullscreen });
      await openDialog(el);
      const modal = page.getByRole('dialog', { name: el.heading });

      await expect.element(modal).toHaveAccessibleDescription(description);
      await expect.element(page.getByText(description, { exact: true })).toBeVisible();
      el.description = '  ';
      await expect.element(modal).not.toHaveAttribute('aria-describedby');
      await expect.element(modal).toHaveAccessibleName(el.heading);
      await expect.element(page.getByText(description, { exact: true })).not.toBeInTheDocument();

      el.description = description;
      await expect.element(modal).toHaveAccessibleDescription(description);
      el.removeAttribute('description');
      await expect.element(modal).not.toHaveAttribute('aria-describedby');
    },
  );

  it('S9 exposes the open dialog as a named modal dialog with zero axe violations', async () => {
    cleanup();
    const main = document.createElement('main');
    document.body.append(main);
    const el = await mountDialog({}, main);

    await openDialog(el);

    await expect.element(page.getByRole('dialog', { name: 'Delete account?' })).toBeInTheDocument();
    expect(internalDialog(el).matches(':modal')).toBe(true);
    await expectAccessible(main);
  });

  it('S10 hides background links from assistive technology while open and restores them after close', async () => {
    cleanup();
    const main = document.createElement('main');
    const settings = document.createElement('a');
    settings.href = '#settings';
    settings.textContent = 'Settings';
    main.append(settings);
    document.body.append(main);
    const el = await mountDialog({}, main);

    await expect.element(page.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
    await openDialog(el);
    settings.focus();
    expect(document.activeElement).not.toBe(settings);

    await el.close();
    await waitFor(() => !el.open, 'dialog closed before background restore assertion');
    await expect.element(page.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
  });

  it('S10 focus-return edges fall back to body or preserve outside focus as specified', async () => {
    cleanup();
    const scrollStart = window.scrollY;
    const opener = document.createElement('button');
    opener.textContent = 'Delete account';
    document.body.append(opener);
    const removedInvokerDialog = await mountDialog();
    opener.focus();
    await openDialog(removedInvokerDialog);
    opener.remove();
    await removedInvokerDialog.close();
    await waitFor(() => !removedInvokerDialog.open, 'removed-invoker dialog closed');
    await waitFor(
      () => document.activeElement === document.body,
      'removed invoker focus fell back',
    );
    expect(document.activeElement).toBe(document.body);
    expect(window.scrollY).toBe(scrollStart);
    removedInvokerDialog.remove();

    document.body.tabIndex = -1;
    document.body.focus({ preventScroll: true });
    document.body.removeAttribute('tabindex');
    const initialOpen = await mountDialog({ open: true });
    await waitFor(
      () => initialOpen.open && internalDialog(initialOpen).open,
      'initial open dialog opened',
    );
    await initialOpen.close();
    await waitFor(() => !initialOpen.open, 'initial open dialog closed');
    await waitFor(() => document.activeElement === document.body, 'initial open focus fell back');
    expect(document.activeElement).toBe(document.body);

    initialOpen.remove();
  });

  it('S12 honors a forced dark scheme: the open surface and its backdrop repaint', async () => {
    cleanup();
    const el = await mountDialog();
    await openDialog(el);

    expect(await repaintedUnderForcedDark(el)).toEqual(
      expect.arrayContaining(['dialog', 'dialog::backdrop']),
    );
    await el.close();
  });

  it('S11 material3 restyles the dialog surface and backdrop through tokens alone', async () => {
    cleanup();
    ensureTokens();
    ensureMaterial3Tokens();
    const el = await mountDialog();
    await openDialog(el);
    const dialog = internalDialog(el);
    const onmarsRadius = getComputedStyle(dialog).borderRadius;
    for (const theme of THEMES) {
      for (const scheme of SCHEMES) {
        themeDocument(theme, scheme);
        await settleAnimations();
        const styles = getComputedStyle(dialog);
        expect(styles.backgroundColor, `${theme} ${scheme} surface`).toBe(
          resolvedColorToken('--ki-dialog-bg', scheme),
        );
        expect(styles.backgroundImage).toBe('none');
        expect(
          getComputedStyle(dialog, '::backdrop').backgroundColor,
          `${theme} ${scheme} backdrop`,
        ).toBe(resolvedColorToken('--ki-dialog-backdrop-bg', scheme));
      }
    }
    expect(getComputedStyle(dialog).borderRadius).not.toBe(onmarsRadius);
    const footerStyle = getComputedStyle(requireEl(dialog, '[part="footer"]'));
    expect(footerStyle.paddingBlockStart).toBe('0px');
    expect(footerStyle.paddingBlockEnd).toBe('24px');
    await el.close();
  });

  it('S1 S3 renders the solid onmars modal surface, typography, and centering', async () => {
    cleanup();
    const el = await mountDialog();
    await openDialog(el);
    const dialog = internalDialog(el);
    const styles = getComputedStyle(dialog);

    // #343 supplies the solid fill and #342 removes the zero-radius filter.
    expect(styles.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(styles.backgroundImage).toBe('none');
    expect(styles.backdropFilter).toBe('none');

    expect(styles.borderRadius).toBe('18px');
    expect(styles.borderTopWidth).toBe('1px');
    expect(styles.borderTopStyle).toBe('solid');
    expect(styles.boxShadow).toContain('0px 20px 44px');

    // #347 gives the Calma dialog a display heading and keeps body copy 13/20.
    const shadow = el.shadowRoot;
    expect(shadow).not.toBeNull();
    if (!shadow) {
      throw new Error('ki-dialog did not attach a shadow root');
    }
    const heading = requireEl(shadow, '[part="heading"]');
    const headingStyles = getComputedStyle(heading);
    expect(headingStyles.textAlign).toBe('center');
    expect(headingStyles.fontSize).toBe('18px');
    expect(headingStyles.lineHeight).toBe('24px');
    expect(headingStyles.fontFamily).toMatch(/^["']?Newsreader["']?, Georgia, serif$/u);
    expect(headingStyles.fontWeight).toBe('500');

    const body = bodyPart(el);
    const bodyStyles = getComputedStyle(body);
    expect(bodyStyles.textAlign).toBe('center');
    expect(bodyStyles.fontSize).toBe('13px');
    expect(bodyStyles.lineHeight).toBe('20px');
    expect(bodyStyles.fontWeight).toBe('500');

    // Slotted body copy inherits the body_1 typography from part body.
    const paragraph = requireEl(el, 'p');
    expect(getComputedStyle(paragraph).fontSize).toBe('13px');
    expect(getComputedStyle(paragraph).lineHeight).toBe('20px');
  });

  it('S1 splits the surface into header, body and actions sections', async () => {
    cleanup();
    const el = await mountDialog();
    await openDialog(el);
    const shadow = el.shadowRoot;
    if (!shadow) {
      throw new Error('ki-dialog did not attach a shadow root');
    }
    const padding = (element: Element): string[] => {
      const style = getComputedStyle(element);
      return [
        style.paddingBlockStart,
        style.paddingBlockEnd,
        style.paddingInlineStart,
        style.paddingInlineEnd,
      ];
    };
    const heading = requireEl(shadow, '[part="heading"]');
    const body = bodyPart(el);
    const footer = requireEl(shadow, '[part="footer"]');

    expect(getComputedStyle(internalDialog(el)).paddingBlockStart).toBe('0px');
    expect(padding(heading)).toEqual(['16px', '16px', '20px', '20px']);
    expect(padding(body)).toEqual(['20px', '20px', '20px', '20px']);
    expect(padding(footer)).toEqual(['16px', '16px', '20px', '20px']);

    // Hairlines: below the header, above the actions, and nowhere else.
    expect(getComputedStyle(heading).borderBlockEndWidth).toBe('1px');
    expect(getComputedStyle(heading).borderBlockEndStyle).toBe('solid');
    expect(getComputedStyle(footer).borderBlockStartWidth).toBe('1px');
    expect(getComputedStyle(footer).borderBlockStartStyle).toBe('solid');
    expect(getComputedStyle(body).borderBlockStartWidth).toBe('0px');

    // The sections touch: the paddings alone space them.
    expect(heading.getBoundingClientRect().bottom).toBeCloseTo(body.getBoundingClientRect().top, 0);
    expect(body.getBoundingClientRect().bottom).toBeCloseTo(footer.getBoundingClientRect().top, 0);
    const cancel = footerButton(el, 'Cancel').getBoundingClientRect();
    const destroy = footerButton(el, 'Delete').getBoundingClientRect();
    expect(destroy.left - cancel.right).toBeCloseTo(12, 0);
    await el.close();
  });

  it('S18 keeps both keyboard focus outlines inside the compact onmars footer', async () => {
    cleanup();
    await browserCommands.emulateReducedMotion('reduce');
    try {
      const el = await mountDialog(
        {},
        document.body,
        `<button type="button" autofocus>Review changes</button>
         <ki-button slot="footer">Cancel</ki-button>
         <ki-button slot="footer">Confirm</ki-button>`,
      );
      const dialog = internalDialog(el);
      const footer = requireEl(dialog, '[part="footer"]');
      await openDialog(el);
      await expect.poll(() => activeElementDeep()).toBe(el.querySelector('[autofocus]'));

      const footerStyle = getComputedStyle(footer);
      expect(footerStyle.paddingBlockStart).toBe('16px');
      expect(footerStyle.paddingBlockEnd).toBe('16px');
      const bounds = footer.getBoundingClientRect();

      for (const name of ['Cancel', 'Confirm']) {
        const action = page.getByRole('button', { name, exact: true });
        await expect.element(action).toBeVisible();
        const button = action.element();
        const restingOutline = getComputedStyle(button).outlineColor;
        await userEvent.keyboard('{Tab}');
        await expect.poll(() => activeElementDeep()).toBe(button);
        expect(button.matches(':focus-visible')).toBe(true);

        const style = getComputedStyle(button);
        expect(style.outlineStyle).toBe('solid');
        expect(style.outlineColor).not.toBe(restingOutline);
        expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThan(0);
        const extent =
          Number.parseFloat(style.outlineWidth) + Number.parseFloat(style.outlineOffset);
        const buttonBounds = button.getBoundingClientRect();
        expect(buttonBounds.top - extent).toBeGreaterThan(bounds.top);
        expect(buttonBounds.bottom + extent).toBeLessThan(bounds.bottom);
        expect(buttonBounds.left - extent).toBeGreaterThan(bounds.left);
        expect(buttonBounds.right + extent).toBeLessThan(bounds.right);
      }
      await el.close();
    } finally {
      cleanup();
      await browserCommands.emulateReducedMotion(null);
    }
  });

  it('S13 dialog actions follow the right-to-left writing direction', async () => {
    cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mountDialog();
    await openDialog(el);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const actions = [...el.querySelectorAll<HTMLButtonElement>('[slot="footer"]')].map((action) =>
      action.textContent.trim(),
    );

    expect(getComputedStyle(internalDialog(el)).direction).toBe('rtl');
    expect(actions).toEqual(['Cancel', 'Delete']);
  });
});

describe('ki-dialog boolean attributes', () => {
  it('S1 S15 S17 reflects a property opening so removing the attribute dismisses it', async () => {
    cleanup();
    const el = await mountDialog();
    el.open = true;
    expect(el.hasAttribute('open')).toBe(true);
    await expect.poll(() => internalDialog(el).matches(':modal')).toBe(true);

    const closed = nextClose(el);
    el.removeAttribute('open');
    await closed;
    expect(el.open).toBe(false);
    expect(el.hasAttribute('open')).toBe(false);
  });

  it.each(['method', 'escape'] as const)(
    'S1 S15 S17 reflects a markup opening after %s dismisses it',
    async (via) => {
      cleanup();
      const el = await mountDialog({ open: true });
      const closed = nextClose(el);
      if (via === 'method') await el.close();
      else await userEvent.keyboard('{Escape}');
      expect((await closed).detail.reason).toBe(via);
      expect(el.open).toBe(false);
      expect(el.hasAttribute('open')).toBe(false);
    },
  );

  it('S17 open="false" in the markup leaves the page interactive', async () => {
    cleanup();
    const el = await mountDialog({ open: 'false' });
    expect(internalDialog(el).matches(':modal')).toBe(false);
  });

  it('S17 closes an open modal when open is changed to "false"', async () => {
    cleanup();
    const el = await mountDialog({ open: true });
    const dialog = internalDialog(el);
    expect(dialog.matches(':modal')).toBe(true);

    el.setAttribute('open', 'false');
    await Promise.resolve();

    expect(el.open).toBe(false);
    expect(dialog.matches(':modal')).toBe(false);
    expect(el.hasAttribute('open')).toBe(false);
  });

  it('S15 S17 coalesces consecutive open attribute changes before transitioning', async () => {
    cleanup();
    const el = await mountDialog({ open: true });
    const dialog = internalDialog(el);
    const events: CloseReason[] = [];
    el.addEventListener('ki-close', (event) => {
      events.push((event as KiCloseEvent).detail.reason);
    });

    el.setAttribute('open', 'false');
    el.setAttribute('open', 'true');
    await el.show();

    expect(el.open).toBe(true);
    expect(el.hasAttribute('open')).toBe(true);
    expect(dialog.matches(':modal')).toBe(true);
    expect(events).toEqual([]);
    const focused = document.activeElement;
    expect(focused === el || el.contains(focused), 'focus stays in the reopened dialog').toBe(true);
  });
});
