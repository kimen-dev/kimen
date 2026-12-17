import { required } from './display-structure';
import { expectTextWeight } from './design-rules';
import { markBrowserNotApplicable } from './suite-applicability';
import material3Css from '@kimen/tokens/css/material3?raw';
// @spec:011-ki-alert
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). They live outside src/ so
// Stencil never compiles them; the build gate runs before type-aware gates.
import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineCustomElement } from '../dist/components/ki-alert.js';
import { expectAccessible } from './axe';
import { hasVisibleShadow } from './contracts';
import { repaintedUnderForcedDark } from './color-scheme';
import { disableComponentEffectShadows } from './flat-effects';
import { resolvedColorToken } from './resolved-token';
import { SCHEMES, settleAnimations, THEMES, themeDocument } from './modes';

type KiAlertElement = HTMLElement & {
  dismissed: boolean;
  dismissible: boolean;
  dismissLabel: string;
  heading: string;
  layout: 'inline' | 'stacked';
  tone: string;
};

const STYLE_ID = 'ki-alert-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-alert-browser-material3-token-style';
const tones = ['neutral', 'success', 'danger', 'info', 'warning'] as const;

beforeAll(() => {
  defineCustomElement();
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

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

async function mount(
  message = 'We could not save your changes',
  attributes: Partial<
    Record<'dismissed' | 'dismissible' | 'dismiss-label' | 'heading' | 'tone', string | boolean>
  > = {},
  parent: ParentNode = document.body,
): Promise<KiAlertElement> {
  ensureTokens();
  const el = document.createElement('ki-alert') as KiAlertElement;
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === 'boolean') {
      el.toggleAttribute(name, value);
    } else {
      el.setAttribute(name, value);
    }
  }
  el.textContent = message;
  parent.appendChild(el);
  await customElements.whenDefined('ki-alert');
  const deadline = Date.now() + 1000;
  while (!el.shadowRoot?.hasChildNodes() && Date.now() < deadline) {
    await nextFrame();
  }
  await nextFrame();
  return el;
}

function part(el: KiAlertElement, name: string): HTMLElement {
  const node = el.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  expect(node, `missing part ${name}`).toBeInstanceOf(HTMLElement);
  if (!node) {
    throw new Error(`ki-alert did not render part="${name}"`);
  }
  return node;
}

/** Axe contrast scans must wait out the one-shot opacity entrance (the
 * alert surface animates in under no-preference motion). */
async function motionSettled(el: Element | ShadowRoot): Promise<void> {
  const deadline = Date.now() + 2000;
  // A shadow root lists the animations of its own tree; an element's subtree
  // stops at its shadow boundary.
  const running = (): Animation[] =>
    el instanceof ShadowRoot ? el.getAnimations() : el.getAnimations({ subtree: true });
  while (running().length > 0 && Date.now() < deadline) {
    await nextFrame();
  }
}

function liveWrapper(el: KiAlertElement): HTMLElement {
  const node = el.shadowRoot?.querySelector<HTMLElement>('.live');
  expect(node, 'missing live wrapper').toBeInstanceOf(HTMLElement);
  if (!node) {
    throw new Error('ki-alert did not render its live wrapper');
  }
  return node;
}

function dismissButton(el: KiAlertElement): HTMLButtonElement | null {
  return el.shadowRoot?.querySelector<HTMLButtonElement>('[part="dismiss"]') ?? null;
}

const browserCommands = commands as unknown as {
  emulateForcedColors: (forcedColors: 'active' | 'none' | null) => Promise<boolean | undefined>;
  emulateReducedMotion: (motion: 'reduce' | null) => Promise<void>;
  emulateReducedTransparency: (transparency: 'reduce' | 'no-preference' | null) => Promise<boolean>;
  accessibilityTree: () => Promise<
    { role: string; name: string; live: unknown; text: string }[] | null
  >;
};

// The real accessibility tree comes over CDP, on Chromium alone (the engine
// the PR gate runs); elsewhere the command answers null.
const IS_CHROMIUM = navigator.userAgent.includes('Chrome/');

const ICON =
  '<svg slot="icon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="currentColor"></circle></svg>';

/** An alert composed the way a page writes one: heading, icon and actions are optional. */
async function mountComposed(
  options: {
    message?: string;
    heading?: string;
    layout?: KiAlertElement['layout'];
    tone?: string;
    dismissible?: boolean;
    icon?: string;
    actions?: string[];
  } = {},
  parent: ParentNode = document.body,
): Promise<KiAlertElement> {
  ensureTokens();
  const el = document.createElement('ki-alert') as KiAlertElement;
  if (options.tone !== undefined) {
    el.setAttribute('tone', options.tone);
  }
  if (options.heading !== undefined) {
    el.setAttribute('heading', options.heading);
  }
  if (options.layout !== undefined) {
    el.setAttribute('layout', options.layout);
  }
  el.toggleAttribute('dismissible', options.dismissible === true);
  el.innerHTML = `${options.icon ?? ''}${options.message ?? 'Something you might like to know.'}${(
    options.actions ?? []
  )
    .map((label) => `<button slot="actions" type="button">${label}</button>`)
    .join('')}`;
  parent.appendChild(el);
  await customElements.whenDefined('ki-alert');
  await expect.poll(() => el.shadowRoot?.querySelector('[part="card"]')).not.toBeNull();
  await nextFrame();
  await nextFrame();
  await motionSettled(el.shadowRoot ?? el);
  return el;
}

/** The text a live region exposes: its own nodes plus what its slots render. */
function exposedText(node: Node): string {
  if (node instanceof HTMLSlotElement) {
    return node.assignedNodes({ flatten: true }).map(exposedText).join(' ');
  }
  if (node instanceof Element && node.getAttribute('aria-hidden') === 'true') {
    return '';
  }
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }
  return [...node.childNodes].map(exposedText).join(' ');
}

function liveText(el: KiAlertElement): string {
  return exposedText(liveWrapper(el)).replace(/\s+/gu, ' ').trim();
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

/** The box inside an element's border: where its padding starts. */
function inner(element: Element): DOMRect {
  const outer = box(element);
  const style = getComputedStyle(element);
  const [top, right, bottom, left] = [
    style.borderTopWidth,
    style.borderRightWidth,
    style.borderBottomWidth,
    style.borderLeftWidth,
  ].map(Number.parseFloat) as [number, number, number, number];
  return new DOMRect(
    outer.left + left,
    outer.top + top,
    outer.width - left - right,
    outer.height - top - bottom,
  );
}

/** The vertical centre of a text block's first line box. */
function firstLineCenter(element: Element): number {
  return box(element).top + Number.parseFloat(getComputedStyle(element).lineHeight) / 2;
}

/** The vertical centre of a box. */
function middle(rect: DOMRect): number {
  return rect.top + rect.height / 2;
}

/** A frame reads as a circle when its corner radius reaches half its side. */
function isRound(element: Element): boolean {
  const radius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius);
  return radius >= Math.min(box(element).width, box(element).height) / 2;
}

/** What a part paints: fill and ink, for telling tones apart. */
function paint(element: Element): string {
  const style = getComputedStyle(element);
  return `${style.backgroundColor} / ${style.color}`;
}

describe('ki-alert in a real browser', () => {
  it('S1 presents the danger message with its icon in the danger tone, unlike the neutral one', async () => {
    cleanup();
    const neutral = await mountComposed({ message: 'Service notice', tone: 'neutral', icon: ICON });
    const el = await mountComposed({
      message: 'We could not save your changes',
      tone: 'danger',
      icon: ICON,
    });
    const message = part(el, 'message');

    expect(
      message
        .querySelector('slot')
        ?.assignedNodes()
        .map((node) => node.textContent),
    ).toEqual(['We could not save your changes']);
    expect(getComputedStyle(part(el, 'icon')).backgroundColor).not.toMatch(/, 0\)$/u);
    expect(paint(part(el, 'icon'))).not.toBe(paint(part(neutral, 'icon')));
  });

  it('S1 gives each of the five tones an icon of its own', async () => {
    cleanup();
    const icons = new Set<string>();

    for (const tone of tones) {
      const el = await mountComposed({ message: tone, tone, icon: ICON });
      icons.add(paint(part(el, 'icon')));
    }

    expect(icons.size).toBe(tones.length);
  });

  it('S5 renders an unrecognized tone exactly like the neutral tone, as a polite status', async () => {
    cleanup();
    const neutral = await mountComposed({ message: 'Service notice', tone: 'neutral', icon: ICON });
    const unknown = await mountComposed({ message: 'Service notice', tone: 'banana', icon: ICON });
    const danger = await mountComposed({ message: 'Service notice', tone: 'danger', icon: ICON });

    expect(paint(part(unknown, 'card'))).toBe(paint(part(neutral, 'card')));
    expect(paint(part(unknown, 'icon'))).toBe(paint(part(neutral, 'icon')));
    expect(paint(part(unknown, 'icon'))).not.toBe(paint(part(danger, 'icon')));
    expect(liveWrapper(unknown).getAttribute('role')).toBe('status');
    expect(dismissButton(unknown)).toBeNull();
  });

  it('S2 renders the heading before the message in visual flow', async () => {
    cleanup();
    const el = await mount('Restart soon', { heading: 'Update available' });
    const heading = part(el, 'heading');
    const message = part(el, 'message');

    expect(heading.getBoundingClientRect().top).toBeLessThanOrEqual(
      message.getBoundingClientRect().top,
    );
  });

  it('S9 exposes a dynamically appended danger alert assertively without moving focus', async () => {
    cleanup();
    const button = document.createElement('button');
    button.textContent = 'Save';
    document.body.append(button);
    button.focus();

    const el = await mount('We could not save your changes', {
      heading: 'Save failed',
      tone: 'danger',
    });

    expect(liveWrapper(el).getAttribute('role')).toBe('alert');
    expect([...liveWrapper(el).children].map((node) => node.getAttribute('part'))).toEqual([
      'heading',
      'message',
    ]);
    expect(document.activeElement).toBe(button);
  });

  it('S17 exposes a dynamically appended warning alert assertively without moving focus', async () => {
    cleanup();
    const button = document.createElement('button');
    button.textContent = 'Continue';
    document.body.append(button);
    button.focus();

    const el = await mount('Your session expires in one minute', { tone: 'warning' });

    expect(liveWrapper(el).getAttribute('role')).toBe('alert');
    expect(document.activeElement).toBe(button);
  });

  it('S10 exposes a dynamically appended success alert as a polite status without moving focus', async () => {
    cleanup();
    const button = document.createElement('button');
    button.textContent = 'Continue';
    document.body.append(button);
    button.focus();

    const el = await mount('Profile saved', { tone: 'success' });

    expect(liveWrapper(el).getAttribute('role')).toBe('status');
    expect(document.activeElement).toBe(button);
  });

  it('S18 exposes info and neutral alerts as polite status updates', async () => {
    cleanup();

    const info = await mount('Maintenance starts at midnight', { tone: 'info' });
    const neutral = await mount('Maintenance starts at midnight', { tone: 'neutral' });

    expect(liveWrapper(info).getAttribute('role')).toBe('status');
    expect(liveWrapper(neutral).getAttribute('role')).toBe('status');
  });

  it('S9 exposes an alert present since initial load with its role', async () => {
    cleanup();

    const el = await mount('We could not save your changes', { tone: 'danger' });

    expect(liveWrapper(el).getAttribute('role')).toBe('alert');
  });

  it('S18 exposes an empty alert as an empty live region with no phantom content', async () => {
    cleanup();

    const el = await mount('', { tone: 'neutral' });

    expect(liveWrapper(el).getAttribute('role')).toBe('status');
    expect(liveWrapper(el).textContent.trim()).toBe('');
  });

  it('S9 S10 S17 S18 have zero axe violations across five tones', async () => {
    cleanup();
    ensureTokens();
    const main = document.createElement('main');
    document.body.append(main);

    for (const tone of tones) {
      await mount(`${tone} alert`, { heading: `${tone} heading`, tone }, main);
    }

    await motionSettled(main);
    await expectAccessible(main);
  });

  it('S3 a keyboard dismissal hides the alert and notifies the page exactly once', async () => {
    cleanup();
    const region = document.createElement('main');
    document.body.append(region);
    const el = await mount('Backup completed', { dismissible: true }, region);
    const next = document.createElement('button');
    next.textContent = 'Save';
    region.append(next);
    const message = page.getByText('Backup completed', { exact: true });
    const button = page.getByRole('button', { name: 'Dismiss' });
    const events: CustomEvent<null>[] = [];
    const stateAtDismiss: unknown[] = [];
    region.addEventListener('ki-dismiss', (event) => {
      event.preventDefault();
      events.push(event as CustomEvent<null>);
      stateAtDismiss.push({
        reflected: el.hasAttribute('dismissed'),
        liveRegion: el.shadowRoot?.querySelector('[role="status"], [role="alert"]'),
        focused: document.activeElement,
      });
    });

    await expect.element(message).toBeVisible();
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => el.shadowRoot?.activeElement).toBe(button.element());
    await userEvent.keyboard(' ');

    await expect.element(el).not.toBeVisible();
    await expect.element(button).not.toBeInTheDocument();
    expect(el.dismissed).toBe(true);
    expect(stateAtDismiss).toEqual([{ reflected: true, liveRegion: null, focused: next }]);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      target: el,
      bubbles: true,
      composed: true,
      cancelable: false,
      detail: null,
    });
  });

  // A press shows whatever the input. Firefox never matches `:active` on a
  // button held with Space, so from the keyboard the press shows there only
  // because the component marks it itself (utils/keyboard-press).
  it('S3 the dismiss button changes appearance while Space is held on it', async () => {
    cleanup();
    const el = await mount('Backup completed', { dismissible: true });
    const button = dismissButton(el);
    if (!button) {
      throw new Error('ki-alert did not render a dismiss button');
    }
    await motionSettled(el);
    const painted = (): string => {
      const style = getComputedStyle(button);
      return [style.color, style.backgroundImage, style.boxShadow, style.transform].join('|');
    };
    button.focus();
    await nextFrame();
    const focused = painted();

    // `{ >}` holds the key down; the matching `{/ }` releases it.
    await userEvent.keyboard('{ >}');
    await nextFrame();
    await nextFrame();
    const held = painted();
    await userEvent.keyboard('{/ }');

    expect(held, 'the dismiss button looks the same while held from the keyboard').not.toBe(
      focused,
    );
  });

  it('S3 programmatic dismissed changes fire no ki-dismiss event', async () => {
    cleanup();
    const el = await mount('Backup completed', { dismissible: true });
    let events = 0;
    el.addEventListener('ki-dismiss', () => {
      events += 1;
    });

    el.dismissed = true;
    await nextFrame();

    expect(events).toBe(0);
  });

  it('S4 non-dismissible alerts render no dismiss control', async () => {
    cleanup();
    const el = await mount('Backup completed');

    expect(dismissButton(el)).toBeNull();
  });

  it('S19 clearing dismissed restores the visible message and its live region', async () => {
    cleanup();
    const el = await mount('Backup completed', { dismissed: true, dismissible: true });
    const message = page.getByText('Backup completed', { exact: true });
    await expect.element(el).not.toBeVisible();

    el.dismissed = false;

    await expect.element(message).toBeVisible();
    await expect.element(page.getByRole('status')).toBeVisible();
    expect(liveText(el)).toBe('Backup completed');
    await expect.element(page.getByRole('button', { name: 'Dismiss' })).toBeVisible();
  });

  it('S6 reaches the dismiss control with Tab and shows visible focus', async () => {
    cleanup();
    const el = await mount('Backup completed', { dismissible: true });
    const button = dismissButton(el);

    await userEvent.keyboard('{Tab}');

    expect(button).toBeInstanceOf(HTMLButtonElement);
    expect(el.shadowRoot?.activeElement).toBe(button);
    if (!button) {
      throw new Error('ki-alert did not render a dismiss button');
    }
    const focused = getComputedStyle(button);
    expect(`${focused.outlineStyle} ${focused.boxShadow}`).not.toBe('none none');
  });

  it('S6 keeps the dismiss focus halo with component effect shadows disabled (#349)', async () => {
    cleanup();
    const el = await mount('Backup completed', { dismissible: true });
    disableComponentEffectShadows(el);

    await userEvent.keyboard('{Tab}');

    const button = part(el, 'dismiss');
    expect(button.matches(':focus-visible')).toBe(true);
    await expect
      .poll(() => getComputedStyle(button, '::after').boxShadow)
      .toMatch(/0px 0px 0px 3px/u);
  });

  it('S7 keyboard activation with Enter and Space dismisses exactly once each', async () => {
    cleanup();
    const enterAlert = await mount('Backup completed', { dismissible: true });
    const enterButton = dismissButton(enterAlert);
    let enterEvents = 0;
    enterAlert.addEventListener('ki-dismiss', () => {
      enterEvents += 1;
    });
    enterButton?.focus();
    await userEvent.keyboard('{Enter}');
    await nextFrame();

    cleanup();
    const spaceAlert = await mount('Backup completed', { dismissible: true });
    const spaceButton = dismissButton(spaceAlert);
    let spaceEvents = 0;
    spaceAlert.addEventListener('ki-dismiss', () => {
      spaceEvents += 1;
    });
    spaceButton?.focus();
    await userEvent.keyboard(' ');
    await nextFrame();

    expect(enterEvents).toBe(1);
    expect(spaceEvents).toBe(1);
  });

  it('S8 non-dismissible alerts add no tab stop before Save', async () => {
    cleanup();
    await mount('Read only');
    const save = document.createElement('button');
    save.tabIndex = 0;
    save.textContent = 'Save';
    document.body.append(save);

    await userEvent.keyboard('{Tab}');

    expect(document.activeElement).toBe(save);
  });

  it('S16 keyboard dismissal hands focus to the following Save button', async () => {
    cleanup();
    const el = await mount('Backup completed', { dismissible: true });
    const save = document.createElement('button');
    save.tabIndex = 0;
    save.textContent = 'Save';
    document.body.append(save);
    const button = dismissButton(el);

    button?.focus();
    await userEvent.keyboard('{Enter}');
    await nextFrame();

    expect(document.activeElement).toBe(save);
    expect(el.shadowRoot?.activeElement).not.toBe(button);
  });

  it('S16 skips a hidden following control and hands focus to the next visible one', async () => {
    cleanup();
    const el = await mount('Backup completed', { dismissible: true });
    const hidden = document.createElement('button');
    hidden.textContent = 'Hidden';
    hidden.hidden = true;
    const visible = document.createElement('button');
    visible.textContent = 'Visible';
    document.body.append(hidden, visible);
    const button = dismissButton(el);

    button?.focus();
    await userEvent.keyboard('{Enter}');
    await nextFrame();

    expect(document.activeElement).toBe(visible);
  });

  it('S16 hands focus to a following focus-delegating custom element', async () => {
    cleanup();
    if (!customElements.get('x-delegating')) {
      customElements.define(
        'x-delegating',
        class extends HTMLElement {
          connectedCallback(): void {
            if (!this.shadowRoot) {
              const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
              root.append(document.createElement('button'));
            }
          }
        },
      );
    }
    const el = await mount('Backup completed', { dismissible: true });
    const delegating = document.createElement('x-delegating');
    document.body.append(delegating);
    const button = dismissButton(el);

    button?.focus();
    await userEvent.keyboard('{Enter}');
    await nextFrame();

    expect(document.activeElement).toBe(delegating);
  });

  // The next alert's dismiss button is the following focus stop, but ki-alert
  // does not delegate focus: focusing its host is a no-op and the handoff
  // dropped focus on the body instead.
  it('S16 keyboard dismissal hands focus to the dismiss control of the next alert', async () => {
    cleanup();
    const first = await mount('Backup completed', { dismissible: true });
    const second = await mount('Sync completed', { dismissible: true });
    const save = document.createElement('button');
    save.textContent = 'Save';
    document.body.append(save);

    await userEvent.keyboard('{Tab}');
    expect(first.shadowRoot?.activeElement).toBe(dismissButton(first));
    await userEvent.keyboard('{Enter}');
    await nextFrame();

    expect(first.dismissed).toBe(true);
    expect(document.activeElement).toBe(second);
    expect(second.shadowRoot?.activeElement).toBe(dismissButton(second));
  });

  it('S16 falls back to the preceding control when nothing focusable follows the alert', async () => {
    cleanup();
    const back = document.createElement('button');
    back.textContent = 'Back';
    document.body.append(back);
    const el = await mount('Backup completed', { dismissible: true });

    dismissButton(el)?.focus();
    await userEvent.keyboard('{Enter}');
    await nextFrame();

    expect(el.dismissed).toBe(true);
    expect(document.activeElement).toBe(back);
  });

  // A scan of the body's own children would miss an alert nested in a section
  // and hand focus to the control that precedes it.
  it('S16 hands focus to the control that follows a nested alert in document order', async () => {
    cleanup();
    const main = document.createElement('main');
    const back = document.createElement('button');
    back.textContent = 'Back';
    const section = document.createElement('section');
    const save = document.createElement('button');
    save.textContent = 'Save';
    main.append(back, section, save);
    document.body.append(main);
    const el = await mount('Backup completed', { dismissible: true }, section);

    dismissButton(el)?.focus();
    await userEvent.keyboard('{Enter}');
    await nextFrame();

    expect(el.dismissed).toBe(true);
    expect(document.activeElement).toBe(save);
  });

  it('S6 keeps the dismiss target at least 24 by 24 CSS pixels', async () => {
    cleanup();
    const el = await mount('Backup completed', { dismissible: true });
    const button = dismissButton(el);

    expect(button).toBeInstanceOf(HTMLButtonElement);
    if (!button) {
      throw new Error('ki-alert did not render a dismiss button');
    }
    // Polled, not read once: the fidelity pass gave the chip a gated
    // transform transition (press compress scale 0.96), and a one-shot read
    // taken on the tail of that transition measures 24 x (1 - epsilon) —
    // a frame, not a smaller target. The 24px floor itself is unchanged.
    await expect.poll(() => button.getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
    await expect.poll(() => button.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
  });

  it('S11 exposes the default dismiss label as the button accessible name', async () => {
    cleanup();
    await mount('Backup completed', { dismissible: true });

    await expect.element(page.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
  });

  it('S12 exposes a localized dismiss label as the button accessible name', async () => {
    cleanup();
    const el = await mount('Backup completed', {
      dismissible: true,
      'dismiss-label': 'Descartar',
    });
    const button = dismissButton(el);
    const svg = button?.querySelector('svg');

    await expect.element(page.getByRole('button', { name: 'Descartar' })).toBeInTheDocument();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
  });

  it('S11 S12 have zero axe violations on dismissible variants', async () => {
    cleanup();
    ensureTokens();
    const main = document.createElement('main');
    document.body.append(main);

    await mount('Backup completed', { dismissible: true }, main);
    await mount('Copia completada', { dismissible: true, 'dismiss-label': 'Descartar' }, main);

    await motionSettled(main);
    await expectAccessible(main);
  });

  it('S14 honors a forced dark scheme: the surface, the heading and the message repaint', async () => {
    cleanup();
    const el = await mount('We could not save your changes', {
      heading: 'Save failed',
      tone: 'danger',
    });

    // A2: the card carries the surface; the shell paints nothing in onmars.
    expect(await repaintedUnderForcedDark(el)).toEqual(
      expect.arrayContaining(['card', 'heading', 'message']),
    );
  });

  it('S13 material3 restyles all five alert tones through tokens alone', async () => {
    cleanup();
    ensureTokens();
    ensureMaterial3Tokens();
    const alerts = await Promise.all(tones.map((tone) => mount(tone, { tone })));
    for (const theme of THEMES) {
      for (const scheme of SCHEMES) {
        themeDocument(theme, scheme);
        await settleAnimations();
        for (const [index, tone] of tones.entries()) {
          const el = alerts[index];
          if (!el) throw new Error(`Missing ${tone} alert`);
          expect(
            getComputedStyle(part(el, 'card')).backgroundColor,
            `${theme} ${scheme} ${tone}`,
          ).toBe(resolvedColorToken(`--ki-alert-${tone}-bg`, scheme));
        }
      }
    }
  });

  it('S1 draws the hairline card with the 12px stack gap and 4px text-stack gap', async () => {
    cleanup();
    const el = await mount('Restart soon', { heading: 'Update available', tone: 'info' });
    const computed = getComputedStyle(part(el, 'card'));

    // A2: onmars v2 edges the card with a hairline in the tone's outline.
    expect(computed.borderTopWidth).toBe('1px');
    expect(computed.borderTopStyle).toBe('solid');
    expect(computed.rowGap).toBe('12px');

    // Text_wrap: heading→description stack gap is Space/xs (4px), not the
    // outer card gap.
    const live = liveWrapper(el);
    expect(getComputedStyle(live).rowGap).toBe('4px');
  });

  it('S1 renders the message at the MarsUI 13/20 para line height', async () => {
    cleanup();
    const el = await mount('Something you might like to know.');
    const message = part(el, 'message');

    expect(getComputedStyle(message).fontSize).toBe('13px');
    expect(getComputedStyle(message).lineHeight).toBe('20px');
  });

  it('S6 renders a flat circular dismiss control', async () => {
    cleanup();
    const el = await mount('Backup completed', { dismissible: true });
    const button = dismissButton(el);

    expect(button).toBeInstanceOf(HTMLButtonElement);
    if (!button) {
      throw new Error('ki-alert did not render a dismiss button');
    }
    await motionSettled(el);
    const computed = getComputedStyle(button);

    // A circle with a hairline border on a fill that distinguishes it from
    // the alert surface. Square to layout precision: at a fractional position
    // on the page the box the engine reports is a float away from 24 x 24.
    const box = button.getBoundingClientRect();
    expect(box.width).toBeCloseTo(box.height, 3);
    expect(Number.parseFloat(computed.borderTopLeftRadius)).toBeGreaterThanOrEqual(box.width / 2);
    expect(Number.parseFloat(computed.borderTopWidth)).toBeGreaterThan(0);
    expect(computed.backgroundColor).not.toBe(getComputedStyle(part(el, 'alert')).backgroundColor);

    expect(hasVisibleShadow(computed.boxShadow)).toBe(false);

    // #342 lets Calma disable the filter entirely.
    expect(computed.backdropFilter).toBe('none');
  });

  it('S15 keeps the message leading and dismiss control trailing under RTL', async () => {
    cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mount('Backup completed', { dismissible: true });
    const message = part(el, 'message');
    const dismiss = dismissButton(el);

    expect(dismiss).toBeInstanceOf(HTMLButtonElement);
    if (!dismiss) {
      throw new Error('ki-alert did not render a dismiss button');
    }
    expect(message.getBoundingClientRect().left).toBeGreaterThan(
      dismiss.getBoundingClientRect().left,
    );
  });
});

describe('ki-alert card, icon and actions', () => {
  it('S20 paints its content as one flat card with a hairline edge', async () => {
    cleanup();
    const el = await mountComposed({ heading: 'Backup completed', tone: 'info' });
    const shellPart = part(el, 'alert');
    const cardPart = part(el, 'card');
    const shell = getComputedStyle(shellPart);
    const card = getComputedStyle(cardPart);

    // A2: no frame around the card — the shell paints nothing and holds no padding.
    expect(shell.paddingBlockStart).toBe('0px');
    expect(shell.paddingInlineStart).toBe('0px');
    expect(shell.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect([box(cardPart).width, box(cardPart).height]).toEqual([
      box(shellPart).width,
      box(shellPart).height,
    ]);
    expect(card.paddingBlockStart).toBe('12px');
    expect(card.paddingInlineStart).toBe('12px');
    expect(card.borderTopLeftRadius).toBe('12px');
    expect(card.borderTopWidth).toBe('1px');
    expect(hasVisibleShadow(card.boxShadow)).toBe(false);
  });

  it.each(['onmars', 'material3'])(
    'S21 a slotted icon leads the heading in a round 24px frame under %s',
    async (theme) => {
      cleanup();
      ensureTokens();
      ensureMaterial3Tokens();
      document.documentElement.setAttribute('data-ki-theme', theme);
      try {
        const el = await mountComposed({ heading: 'Backup completed', icon: ICON });
        const icon = part(el, 'icon');
        const card = inner(part(el, 'card'));
        const heading = box(part(el, 'heading'));

        expect(el.layout).toBe('inline');
        expect(el.getAttribute('layout')).toBe('inline');
        expect(box(icon)).toMatchObject({ width: 24, height: 24 });
        expect(isRound(icon)).toBe(true);
        // The frame sits at the card's inline-start inset, centred on the
        // heading's first line box (24px in onmars, 20px in Material 3).
        expect(box(icon).left - card.left).toBeCloseTo(12, 0);
        expect(box(icon).top - card.top).toBeCloseTo(12, 0);
        expect(middle(box(icon))).toBeCloseTo(firstLineCenter(part(el, 'heading')), 0);
        expect(heading.left - box(icon).right).toBeCloseTo(12, 0);
        expect(box(part(el, 'message')).left).toBeCloseTo(heading.left, 0);
      } finally {
        cleanup();
      }
    },
  );

  it('S21 the inline frame size and gap can be customized through tokens', async () => {
    cleanup();
    await browserCommands.emulateReducedMotion('reduce');
    try {
      const el = await mountComposed({ heading: 'Backup completed', icon: ICON });
      el.style.setProperty('--ki-alert-inline-icon-size', '28px');
      el.style.setProperty('--ki-alert-icon-gap', '20px');
      const icon = box(part(el, 'icon'));

      expect(icon).toMatchObject({ width: 28, height: 28 });
      expect(box(part(el, 'heading')).left - icon.right).toBeCloseTo(20, 0);
      // A frame taller than the 24px heading line keeps that line centred on it ...
      expect(middle(icon)).toBeCloseTo(firstLineCenter(part(el, 'heading')), 0);

      // ... and a frame shorter than it moves down to the line's centre.
      el.style.setProperty('--ki-alert-inline-icon-size', '16px');
      expect(box(part(el, 'icon'))).toMatchObject({ width: 16, height: 16 });
      expect(middle(box(part(el, 'icon')))).toBeCloseTo(firstLineCenter(part(el, 'heading')), 0);
    } finally {
      await browserCommands.emulateReducedMotion(null);
    }
  });

  it('S38 the reflected stacked layout puts a round 32px frame above the heading', async () => {
    cleanup();
    const el = await mountComposed({ heading: 'Backup completed', icon: ICON, layout: 'stacked' });
    const icon = part(el, 'icon');
    const heading = box(part(el, 'heading'));

    expect(el.layout).toBe('stacked');
    expect(box(icon)).toMatchObject({ width: 32, height: 32 });
    expect(isRound(icon)).toBe(true);
    expect(box(icon).top - inner(part(el, 'card')).top).toBeCloseTo(12, 0);
    expect(heading.top - box(icon).bottom).toBeCloseTo(12, 0);
    expect(heading.left).toBeCloseTo(box(icon).left, 0);

    el.layout = 'inline';
    await expect.poll(() => el.getAttribute('layout')).toBe('inline');
    expect(box(part(el, 'heading')).left - box(icon).right).toBeCloseTo(12, 0);
  });

  it('S38 the stacked layout keeps the A1 rows: icon beside the dismiss control, full-width text, then actions', async () => {
    cleanup();
    const el = await mountComposed({
      heading: 'Backup completed',
      icon: ICON,
      layout: 'stacked',
      dismissible: true,
      actions: ['Undo'],
    });
    const card = inner(part(el, 'card'));
    const icon = box(part(el, 'icon'));
    const dismiss = box(part(el, 'dismiss'));
    const heading = box(part(el, 'heading'));
    const message = box(part(el, 'message'));
    const actions = box(part(el, 'actions'));

    // The icon row holds the frame at inline start and the dismiss control at
    // inline end, so the text below it reserves no room for the control.
    expect(icon.left - card.left).toBeCloseTo(12, 0);
    expect(dismiss.top).toBeCloseTo(icon.top, 0);
    expect(card.right - dismiss.right).toBeCloseTo(12, 0);
    for (const text of [heading, message, actions]) {
      expect(text.left - card.left).toBeCloseTo(12, 0);
      expect(card.right - text.right).toBeCloseTo(12, 0);
    }
    expect(heading.top - icon.bottom).toBeCloseTo(12, 0);
    expect(actions.top - message.bottom).toBeCloseTo(12, 0);
    expect(card.bottom - actions.bottom).toBeCloseTo(12, 0);
  });

  it('S22 an alert without an icon reserves no space for one', async () => {
    cleanup();
    const el = await mountComposed({ heading: 'Backup completed' });
    const card = inner(part(el, 'card'));
    const heading = box(part(el, 'heading'));
    const message = box(part(el, 'message'));

    expect(heading.top - card.top).toBeCloseTo(12, 0);
    for (const text of [heading, message]) {
      expect(text.left - card.left).toBeCloseTo(12, 0);
      expect(card.right - text.right).toBeCloseTo(12, 0);
    }
    expect(box(part(el, 'icon')).width).toBe(0);
  });

  it.each(['ltr', 'rtl'])(
    'S39 aligns the icon, wrapped message, Retry and dismissal in %s',
    async (direction) => {
      cleanup();
      const text = 'Something went wrong while saving your changes. Try again.';
      const el = await mountComposed({
        message: text,
        dismissible: true,
        icon: ICON,
        actions: ['Retry'],
      });
      el.dir = direction;
      el.style.inlineSize = '260px';
      const messagePart = part(el, 'message');
      const message = box(messagePart);
      const icon = box(part(el, 'icon'));
      const retry = page.getByRole('button', { name: 'Retry' });
      await expect.element(retry).toBeVisible();
      const action = box(retry.element());
      const dismiss = box(part(el, 'dismiss'));

      expect(message.height).toBeGreaterThan(parseFloat(getComputedStyle(messagePart).lineHeight));
      expect(middle(icon)).toBeCloseTo(firstLineCenter(messagePart), 0);
      expect(icon.top).toBeCloseTo(dismiss.top, 0);
      expect(action.top - message.bottom).toBeCloseTo(12, 0);
      if (direction === 'rtl') {
        expect(icon.left - message.right).toBeCloseTo(12, 0);
        expect(message.left - dismiss.right).toBeCloseTo(12, 0);
        expect(action.right).toBeCloseTo(message.right, 0);
      } else {
        expect(message.left - icon.right).toBeCloseTo(12, 0);
        expect(dismiss.left - message.right).toBeCloseTo(12, 0);
        expect(action.left).toBeCloseTo(message.left, 0);
      }
    },
  );

  it('S23 slotted actions sit in one row at the bottom of the card, 12px after the message', async () => {
    cleanup();
    const el = await mountComposed({
      message: 'Your session expires in one minute',
      actions: ['Sign out', 'Stay signed in'],
    });
    const [signOut, stay] = [...el.querySelectorAll('button[slot="actions"]')].map(box);
    const message = box(part(el, 'message'));
    const card = inner(part(el, 'card'));
    if (!signOut || !stay) {
      throw new Error('missing actions');
    }

    expect(signOut.top).toBeCloseTo(stay.top, 0);
    expect(signOut.right).toBeLessThan(stay.left);
    expect(box(part(el, 'actions')).top - message.bottom).toBeCloseTo(12, 0);
    expect(card.bottom - box(part(el, 'actions')).bottom).toBeCloseTo(12, 0);
  });

  it('S24 an alert without actions ends its card 12px below the message', async () => {
    cleanup();
    const el = await mountComposed({ message: 'Profile saved' });

    expect(inner(part(el, 'card')).bottom - box(part(el, 'message')).bottom).toBeCloseTo(12, 0);
    expect(box(part(el, 'actions')).height).toBe(0);
  });

  it('S25 activating an action leaves the alert in place and fires no ki-dismiss', async () => {
    cleanup();
    const el = await mountComposed({ dismissible: true, actions: ['Retry'] });
    let dismissals = 0;
    el.addEventListener('ki-dismiss', () => {
      dismissals += 1;
    });

    await userEvent.click(page.getByRole('button', { name: 'Retry' }));

    expect(el.dismissed).toBe(false);
    expect(box(part(el, 'card')).height).toBeGreaterThan(0);
    expect(dismissals).toBe(0);
  });

  it.each(['info', 'success', 'warning', 'danger'] as const)(
    'S26 a %s alert keeps the neutral anatomy and wears its tone on the card and the icon',
    async (tone) => {
      cleanup();
      const compose = { heading: 'Heads up', icon: ICON, actions: ['Review'], dismissible: true };
      const neutral = await mountComposed({ ...compose, tone: 'neutral' });
      const toned = await mountComposed({ ...compose, tone });

      for (const name of ['alert', 'heading', 'message', 'dismiss']) {
        expect(paint(part(toned, name)), name).toBe(paint(part(neutral, name)));
      }
      for (const name of ['alert', 'card', 'icon', 'actions']) {
        const [a, b] = [box(part(toned, name)), box(part(neutral, name))];
        expect([a.width, a.height], name).toEqual([b.width, b.height]);
      }
      const [card, neutralCard] = [part(toned, 'card'), part(neutral, 'card')].map((node) =>
        getComputedStyle(node),
      ) as [CSSStyleDeclaration, CSSStyleDeclaration];
      expect(card.backgroundColor).not.toBe(neutralCard.backgroundColor);
      expect(card.borderTopColor).not.toBe(neutralCard.borderTopColor);
      expect(paint(part(toned, 'icon'))).not.toBe(paint(part(neutral, 'icon')));
    },
  );

  it('S27 Tab reaches the dismiss control and then the actions, in reading order', async () => {
    cleanup();
    const el = await mountComposed({
      dismissible: true,
      actions: ['Sign out', 'Stay signed in'],
    });
    (document.activeElement as HTMLElement | null)?.blur();

    await userEvent.keyboard('{Tab}');
    expect(el.shadowRoot?.activeElement).toBe(dismissButton(el));
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.textContent).toBe('Sign out');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.textContent).toBe('Stay signed in');
  });

  it('S28 an action that makes the application dismiss the alert hands focus to the next element', async () => {
    cleanup();
    const main = document.createElement('main');
    document.body.append(main);
    const el = await mountComposed({ actions: ['Undo'] }, main);
    const save = document.createElement('button');
    save.textContent = 'Save';
    main.append(save);
    let dismissals = 0;
    el.addEventListener('ki-dismiss', () => {
      dismissals += 1;
    });
    const undo = el.querySelector<HTMLButtonElement>('button[slot="actions"]');
    undo?.addEventListener('click', () => {
      el.dismissed = true;
    });
    undo?.focus();

    await userEvent.keyboard('{Enter}');

    await expect.poll(() => getComputedStyle(el).display).toBe('none');
    expect(document.activeElement).toBe(save);
    expect(dismissals).toBe(0);
  });

  it('S29 the icon is never part of the announcement', async () => {
    cleanup();
    const el = await mountComposed({
      tone: 'danger',
      heading: 'Payment failed',
      message: 'Your card was declined',
      icon: '<svg slot="icon" role="img" aria-label="Error" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"></circle></svg>',
    });

    expect(liveText(el)).toBe('Payment failed Your card was declined');
    expect(part(el, 'icon').getAttribute('aria-hidden')).toBe('true');

    await nextFrame();
    const nodes = await browserCommands.accessibilityTree();
    if (nodes === null) {
      expect(IS_CHROMIUM, 'Chromium stopped answering its accessibility tree').toBe(false);
      return;
    }
    expect(nodes.filter((node) => node.name === 'Error')).toEqual([]);
    const live = nodes.find((node) => node.live !== null && node.text.includes('Payment failed'));
    expect(live?.text).toContain('Your card was declined');
    expect(live?.text).not.toContain('Error');
  });

  it('S30 actions are reachable buttons outside the announcement', async () => {
    cleanup();
    const el = await mountComposed({
      tone: 'warning',
      message: 'Your session expires in one minute',
      actions: ['Stay signed in'],
    });

    expect(liveWrapper(el).contains(part(el, 'actions'))).toBe(false);
    expect(liveText(el)).toBe('Your session expires in one minute');
    await expect.element(page.getByRole('button', { name: 'Stay signed in' })).toBeVisible();
  });

  it('S31 a theme flattens the shell and the card into one box through tokens alone', async () => {
    cleanup();
    const flat: Record<string, string> = {
      '--ki-alert-shell-padding': '0px',
      '--ki-alert-shell-bg': 'transparent',
      '--ki-alert-shell-backdrop-blur': '0px',
      '--ki-alert-card-shadow': 'none',
    };
    for (const [name, value] of Object.entries(flat)) {
      document.documentElement.style.setProperty(name, value);
    }
    try {
      const el = await mountComposed({ heading: 'Heads up', icon: ICON });
      const shell = box(part(el, 'alert'));
      const card = box(part(el, 'card'));

      expect([card.left, card.top, card.width, card.height]).toEqual([
        shell.left,
        shell.top,
        shell.width,
        shell.height,
      ]);
      expect(getComputedStyle(part(el, 'card')).boxShadow).toBe('none');
      expect(getComputedStyle(part(el, 'alert')).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    } finally {
      for (const name of Object.keys(flat)) {
        document.documentElement.style.removeProperty(name);
      }
    }
  });

  it('S32 icon, dismiss control and actions follow a right-to-left document', async () => {
    cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mountComposed({
      dismissible: true,
      icon: ICON,
      actions: ['Sign out', 'Stay signed in'],
    });
    const card = inner(part(el, 'card'));
    const dismiss = dismissButton(el);
    const [signOut, stay] = [...el.querySelectorAll('button[slot="actions"]')].map(box);
    if (!dismiss || !signOut || !stay) {
      throw new Error('missing controls');
    }

    expect(card.right - box(part(el, 'icon')).right).toBeCloseTo(12, 0);
    const message = box(part(el, 'message'));
    expect(box(part(el, 'icon')).left - message.right).toBeCloseTo(12, 0);
    expect(box(dismiss).left - card.left).toBeCloseTo(12, 0);
    expect(box(dismiss).top - card.top).toBeCloseTo(12, 0);
    expect(signOut.right).toBeCloseTo(message.right, 0);
    expect(signOut.left).toBeGreaterThan(stay.right);
  });

  it('S33 under forced colors the alert keeps its edge and a visible icon', async (test) => {
    cleanup();
    if ((await browserCommands.emulateForcedColors('active')) === false) {
      markBrowserNotApplicable(test, 'forced-colors-query');
    }
    try {
      const el = await mountComposed({ tone: 'info', icon: ICON, actions: ['Review'] });
      const canvasText = (() => {
        const probe = document.createElement('span');
        probe.style.color = 'CanvasText';
        document.body.append(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
      })();
      const shell = getComputedStyle(part(el, 'alert'));

      expect(shell.borderTopStyle).toBe('solid');
      expect(shell.borderTopColor).toBe(canvasText);
      expect(getComputedStyle(part(el, 'icon')).color).toBe(canvasText);
    } finally {
      await browserCommands.emulateForcedColors(null);
    }
  });

  it('S34 reduced transparency makes the shell opaque, drops its blur and keeps the card elevation', async (test) => {
    cleanup();
    document.documentElement.setAttribute('data-ki-color-scheme', 'dark');
    // A theme that raises the card (the A1 master values); onmars v2 lays it flat.
    document.documentElement.style.setProperty('--ki-alert-card-shadow', 'var(--ki-elevation-e5)');
    if (!(await browserCommands.emulateReducedTransparency('reduce'))) {
      document.documentElement.style.removeProperty('--ki-alert-card-shadow');
      markBrowserNotApplicable(test, 'reduced-transparency');
    }
    try {
      const el = await mountComposed({ tone: 'info', icon: ICON });
      const shell = getComputedStyle(part(el, 'alert'));
      const card = getComputedStyle(part(el, 'card'));

      expect(['none', 'blur(0px)']).toContain(shell.backdropFilter);
      expect(shell.backgroundColor).toMatch(/^rgb\(/u);
      expect(card.backgroundColor).toMatch(/^rgb\(/u);
      expect(hasVisibleShadow(card.boxShadow)).toBe(true);
    } finally {
      document.documentElement.style.removeProperty('--ki-alert-card-shadow');
      await browserCommands.emulateReducedTransparency(null);
    }
  });

  it('S35 without an icon the heading leaves room for the dismiss control', async () => {
    cleanup();
    const el = await mountComposed({
      dismissible: true,
      heading: 'Your changes could not be saved because the server is not reachable right now',
    });
    el.style.inlineSize = '260px';
    const heading = box(part(el, 'heading'));
    const dismiss = dismissButton(el);
    if (!dismiss) {
      throw new Error('missing dismiss control');
    }

    // The heading wrapped (more than one 24px line) ...
    expect(heading.height).toBeGreaterThan(30);
    // ... and stops short of the dismiss control.
    expect(heading.right).toBeLessThanOrEqual(box(dismiss).left);
  });
});

// Amendment A2 (2026-11-20): the tone on the card, and a default glyph per tone.
describe('ki-alert default tone glyph', () => {
  type KiIconElement = HTMLElement & { name: string };

  /** The glyph drawn in the icon frame when nothing is slotted, if any. */
  function defaultGlyph(el: KiAlertElement): KiIconElement | null {
    return el.shadowRoot?.querySelector<KiIconElement>('[part="icon"] ki-icon') ?? null;
  }

  it.each([
    ['info', 'info'],
    ['success', 'circle-check'],
    ['warning', 'triangle-alert'],
    ['danger', 'octagon-alert'],
  ] as const)(
    'S36 a %s alert without an icon draws the %s glyph in its tone colors',
    async (tone, name) => {
      cleanup();
      const neutral = await mountComposed({ heading: 'Heads up', tone: 'neutral' });
      const el = await mountComposed({ heading: 'Heads up', tone });
      const glyph = defaultGlyph(el);
      const frame = part(el, 'icon');

      expect(defaultGlyph(neutral)).toBeNull();
      expect(box(part(neutral, 'icon')).height).toBe(0);
      expect(glyph?.name).toBe(name);
      await expect
        .poll(() => glyph?.shadowRoot?.querySelector('svg')?.childElementCount ?? 0)
        .toBeGreaterThan(0);
      const svg = glyph?.shadowRoot?.querySelector('svg');
      if (!glyph || !svg) {
        throw new Error('missing default glyph');
      }
      expect(box(frame).width).toBeCloseTo(24, 0);
      expect(box(part(el, 'heading')).left - box(frame).right).toBeCloseTo(12, 0);
      expect(box(svg)).toMatchObject({ width: 16, height: 16 });
      // The glyph is drawn in the frame's tone ink, and stays out of the announcement.
      expect(getComputedStyle(glyph).color).toBe(getComputedStyle(frame).color);
      expect(frame.getAttribute('aria-hidden')).toBe('true');
      expect(liveText(el)).toBe('Heads up Something you might like to know.');
    },
  );

  it('S36 every tone draws a glyph of its own, in its own ink', async () => {
    cleanup();
    const inks = new Set<string>();
    const names = new Set<string>();
    for (const tone of ['info', 'success', 'warning', 'danger']) {
      const el = await mountComposed({ tone });
      names.add(defaultGlyph(el)?.name ?? '');
      inks.add(paint(part(el, 'icon')));
    }

    expect(names.size).toBe(4);
    expect(inks.size).toBe(4);
  });

  // A2-D4: in onmars a neutral alert's slotted icon keeps the accent off: it
  // sits in the card surface and takes the neutral ink.
  it('S26 draws the onmars neutral icon in the card surface and the neutral ink', async () => {
    cleanup();
    const el = await mountComposed({ heading: 'Heads up', tone: 'neutral', icon: ICON });
    const frame = getComputedStyle(part(el, 'icon'));
    const probe = document.createElement('span');
    document.body.append(probe);
    probe.style.color = 'var(--ki-text-high-em)';
    const ink = getComputedStyle(probe).color;
    probe.style.color = 'var(--ki-text-primary-high-em)';
    const accent = getComputedStyle(probe).color;
    probe.remove();

    expect(frame.backgroundColor).toBe(getComputedStyle(part(el, 'card')).backgroundColor);
    expect(frame.color).toBe(ink);
    expect(frame.color).not.toBe(accent);
  });

  it('S36 default glyphs keep zero axe violations across the four tones', async () => {
    cleanup();
    const main = document.createElement('main');
    document.body.append(main);
    for (const tone of ['info', 'success', 'warning', 'danger']) {
      await mountComposed({ heading: `${tone} heading`, tone }, main);
    }
    await motionSettled(main);
    await expectAccessible(main);
  });

  it('S37 a slotted icon replaces the default glyph, which returns once it is removed', async () => {
    cleanup();
    const el = await mountComposed({ heading: 'Payment failed', tone: 'danger', icon: ICON });

    expect(defaultGlyph(el)).toBeNull();
    const slot = el.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="icon"]');
    expect(slot?.assignedElements().map((node) => node.localName)).toEqual(['svg']);
    expect(box(part(el, 'icon')).width).toBeCloseTo(24, 0);

    el.querySelector('[slot="icon"]')?.remove();

    await expect.poll(() => defaultGlyph(el)?.name).toBe('octagon-alert');
    expect(box(part(el, 'icon')).width).toBeCloseTo(24, 0);
  });
});

it('S40 uses the onmars body text weight', async () => {
  const host = await mount();
  await expect.poll(() => host.shadowRoot?.querySelector('[part="message"]')).toBeTruthy();
  expectTextWeight(required(host.shadowRoot?.querySelector('[part="message"]')), 'body');
});
