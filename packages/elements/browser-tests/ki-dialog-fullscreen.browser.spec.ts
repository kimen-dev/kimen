// @spec:126-fullscreen-dialog
// @spec:012-ki-dialog
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineCustomElement as defineKiButton } from '../dist/components/ki-button.js';
import { defineCustomElement } from '../dist/components/ki-dialog.js';
import { expectAccessible, parkPointer, settleEntryMotion } from './axe';

const browserCommands = commands as unknown as {
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
};

const heading = 'New event';
const modal = () => page.getByRole('dialog', { name: heading });
const field = () => page.getByRole('textbox', { name: 'Title' });
const confirm = () => page.getByRole('button', { name: 'Save' });
const dismiss = () => page.getByRole('button', { name: 'Discard and close' });
const trigger = () => page.getByRole('button', { name: 'Add event' });

type TestDialog = HTMLElement & {
  open: boolean;
  show: () => Promise<void>;
  close: () => Promise<void>;
};

beforeAll(() => {
  defineKiButton();
  defineCustomElement();
  const style = document.createElement('style');
  style.textContent = `${tokensCss}\n${material3Css}`;
  document.head.append(style);
});

afterEach(async () => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
  await page.viewport(414, 896);
  await parkPointer();
});

function mount(mode?: string, confirmLabel?: string): TestDialog {
  const opener = document.createElement('button');
  opener.textContent = 'Add event';
  opener.tabIndex = 0;
  const dialog = document.createElement('ki-dialog') as TestDialog;
  dialog.setAttribute('heading', heading);
  dialog.setAttribute('close-label', 'Discard and close');
  if (mode !== undefined) dialog.setAttribute('fullscreen', mode);
  if (confirmLabel !== undefined) dialog.setAttribute('confirm-label', confirmLabel);
  dialog.innerHTML = '<form><label>Title <input tabindex="0" value="Design review"></label></form>';
  opener.addEventListener('click', () => void dialog.show());
  document.body.append(opener, dialog);
  return dialog;
}

async function openDialog(): Promise<void> {
  // Explicit focus models a keyboard invoker across engines, including WebKit.
  (trigger().element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(modal()).toBeVisible();
  // Visible is not at rest: the surface still rises and scales in, and WebKit
  // can report a stale transform for a frame once that ends. Tests read the
  // surface where the motion leaves it.
  await settleEntryMotion();
}

function part(dialog: TestDialog, name: string): HTMLElement {
  const element = dialog.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (!element) throw new Error(`Missing dialog part ${name}`);
  return element;
}

function hasShadowFocus(control: Element): boolean {
  // The document reports the dialog host for controls inside its shadow tree.
  const root = control.getRootNode();
  return root instanceof ShadowRoot && root.activeElement === control;
}

function fillsViewport(dialog: TestDialog): boolean {
  const rect = part(dialog, 'dialog').getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  return [rect.left, rect.top, clientWidth - rect.right, clientHeight - rect.bottom].every(
    (delta) => Math.abs(delta) < 0.5,
  );
}

it('S1 uses the compact layout below 600px and the centered footer at 600px', async () => {
  await page.viewport(599, 650);
  const dialog = mount('compact', 'Save');
  await openDialog();

  await expect.poll(() => fillsViewport(dialog)).toBe(true);
  const firstField = field().element();
  expect(dialog.shadowRoot?.querySelector('[part~="header"] ki-button')).toHaveAttribute(
    'variant',
    'ghost',
  );

  await page.viewport(600, 650);
  await expect.poll(() => dialog.shadowRoot?.querySelector('[part~="header"]')).toBeNull();
  await expect.poll(() => fillsViewport(dialog)).toBe(false);
  await expect.element(modal()).toBeVisible();
  await expect.element(confirm()).toBeVisible();
  expect(part(dialog, 'footer').querySelector('ki-button')).toHaveAttribute('variant', 'primary');
  expect(field().element()).toBe(firstField);
  await expect.element(field()).toHaveValue('Design review');

  await page.viewport(360, 650);
  await expect.poll(() => fillsViewport(dialog)).toBe(true);
  await expect.element(confirm()).toBeVisible();
});

it('S2 fills the window in always mode at 1024px', async () => {
  await page.viewport(1024, 650);
  const dialog = mount('always');
  dialog.removeAttribute('close-label');
  await openDialog();

  await expect.poll(() => fillsViewport(dialog)).toBe(true);
  await expect.element(page.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
  await expect.element(confirm()).not.toBeInTheDocument();
});

it('S3 keeps the default dialog centered at 360px and reports its legacy close', async () => {
  await page.viewport(360, 650);
  const dialog = mount();
  const observed: { cancelable: boolean; open: boolean }[] = [];
  dialog.addEventListener('ki-close', (event) => {
    event.preventDefault();
    observed.push({ cancelable: event.cancelable, open: dialog.open });
  });
  await openDialog();

  const rect = part(dialog, 'dialog').getBoundingClientRect();
  expect(rect.width).toBeLessThan(document.documentElement.clientWidth);
  await expect.element(dismiss()).not.toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  await expect
    .poll(() => observed[0])
    .toEqual({
      cancelable: true,
      open: false,
    });
});

it('S4 keeps the header in view when its body scrolls', async () => {
  await page.viewport(360, 480);
  const dialog = mount('always', 'Save');
  for (let index = 0; index < 40; index += 1) {
    const paragraph = document.createElement('p');
    paragraph.textContent = 'Event details';
    dialog.append(paragraph);
  }
  await openDialog();
  await expect.poll(() => fillsViewport(dialog)).toBe(true);
  // The fill check passes a few milliseconds before the entry rise ends.
  // WebKit reports the live value of a running transform transition, and
  // once it ends, until the next frame, the transform resolved in its first
  // frames: a read past that end saw the header 11.9px lower (release dry
  // run 45596091516). Compare positions of the surface at rest.
  await settleEntryMotion();
  const body = part(dialog, 'body');
  const header = part(dialog, 'header');
  const top = header.getBoundingClientRect().top;

  body.scrollTop = body.scrollHeight;

  expect(body.scrollTop).toBeGreaterThan(0);
  expect(Math.abs(header.getBoundingClientRect().top - top)).toBeLessThan(0.5);
  expect(part(dialog, 'dialog').scrollTop).toBe(0);
  await expect.element(dismiss()).toBeVisible();
  await expect.element(confirm()).toBeVisible();
});

it('S5 names the native modal and puts initial focus on its first field', async () => {
  const dialog = mount('always', 'Save');
  await openDialog();

  expect(modal().element().matches(':modal')).toBe(true);
  await expect.element(field()).toHaveFocus();
  await expect.element(dismiss()).toBeVisible();
  await expectAccessible(dialog);
});

it.each([
  ['S6', 'Escape', async () => userEvent.keyboard('{Escape}'), 'escape'],
  ['S7', 'close button', async () => dismiss().click(), 'method'],
] as const)(
  '%s %s offers a cancelable close before dismissal',
  async (_id, _via, activate, reason) => {
    const dialog = mount('always');
    const veto = vi.fn((event: Event) => {
      const close = event as CustomEvent<{ reason: string }>;
      close.preventDefault();
      return {
        bubbles: close.bubbles,
        composed: close.composed,
        cancelable: close.cancelable,
        open: dialog.open,
        reason: close.detail.reason,
      };
    });
    dialog.addEventListener('ki-close', veto);
    await openDialog();
    await activate();

    expect(veto).toHaveBeenCalledTimes(1);
    expect(veto.mock.results[0]?.value).toEqual({
      bubbles: true,
      composed: true,
      cancelable: true,
      open: true,
      reason,
    });
    await expect.element(modal()).toBeVisible();
  },
);

it('S7 S25 restores desired visibility when a listener vetoes its own close request', async () => {
  const dialog = mount('always');
  await openDialog();
  dialog.addEventListener(
    'ki-close',
    (event) => {
      void dialog.close();
      event.preventDefault();
    },
    { once: true },
  );
  part(dialog, 'dialog').dispatchEvent(new Event('cancel', { cancelable: true }));

  expect(dialog.open).toBe(true);
  await Promise.resolve();
  expect(part(dialog, 'dialog').matches(':modal')).toBe(true);
});

it.each(['confirm', 'accept close', 'veto close'] as const)(
  'S19 S25 delivers the entire opening announcement before %s',
  async (operation) => {
    const dialog = mount('always', 'Save');
    const order: string[] = [];
    dialog.addEventListener('ki-open', () => {
      order.push('first opening listener');
      const selector = operation === 'confirm' ? '[data-confirm]' : '[data-close]';
      dialog.shadowRoot?.querySelector<HTMLElement>(selector)?.click();
    });
    dialog.addEventListener('ki-open', () => {
      order.push('second opening listener');
    });
    dialog.addEventListener('ki-confirm', () => {
      order.push('confirm');
    });
    dialog.addEventListener('ki-close', (event) => {
      order.push('close');
      if (operation === 'veto close') event.preventDefault();
    });

    await dialog.show();

    expect(order).toEqual([
      'first opening listener',
      'second opening listener',
      operation === 'confirm' ? 'confirm' : 'close',
    ]);
    expect(part(dialog, 'dialog').matches(':modal')).toBe(operation !== 'accept close');
  },
);

it('S19 S25 announces the opening before processing Confirm from autofocus', async () => {
  const dialog = mount('always', 'Save');
  const field = dialog.querySelector('input');
  if (!field) throw new Error('Missing autofocus field');
  field.autofocus = true;
  const saveButton = () => dialog.shadowRoot?.querySelector<HTMLElement>('[data-confirm]');
  await expect.poll(saveButton).toBeTruthy();
  field.addEventListener('focus', () => saveButton()?.click(), { once: true });

  const events: string[] = [];
  let openingId: number | undefined;
  const save = vi.fn();
  dialog.addEventListener('ki-open', (event) => {
    openingId = (event as CustomEvent<{ openingId: number }>).detail.openingId;
    events.push('open');
  });
  dialog.addEventListener('ki-confirm', () => {
    events.push('confirm');
    if (openingId !== undefined) save(openingId);
  });

  await dialog.show();
  expect(events).toEqual(['open', 'confirm']);
  expect(save.mock.calls).toEqual([[openingId]]);
});

it.each([
  ['confirm then close', false, ['open', 'close']],
  ['close then confirm', false, ['open', 'close']],
  ['confirm then close', true, []],
  ['close then confirm', true, []],
] as const)(
  'S25 handles %s during opening beforetoggle (veto: %s)',
  async (order, veto, expected) => {
    const dialog = mount('always', 'Save');
    await expect.poll(() => dialog.shadowRoot?.querySelector('[data-confirm]')).toBeTruthy();
    const modal = part(dialog, 'dialog');
    const events: string[] = [];
    dialog.addEventListener('ki-open', () => events.push('open'));
    dialog.addEventListener('ki-confirm', () => events.push('confirm'));
    dialog.addEventListener('ki-close', () => events.push('close'));
    modal.addEventListener(
      'beforetoggle',
      (event) => {
        if (veto) event.preventDefault();
        const confirm = () =>
          dialog.shadowRoot?.querySelector<HTMLElement>('[data-confirm]')?.click();
        if (order === 'close then confirm') {
          void dialog.close();
          confirm();
        } else {
          confirm();
          void dialog.close();
        }
      },
      { once: true },
    );

    await dialog.show();
    expect(modal.matches(':modal')).toBe(false);
    await expect.poll(() => events).toEqual(expected);
  },
);

it.each([false, true])(
  'S7 S19 announces the opening before the autofocus close request (veto: %s)',
  async (veto) => {
    const dialog = mount('always');
    const field = dialog.querySelector('input');
    if (!field) throw new Error('Missing autofocus field');
    field.autofocus = true;
    const closeButton = () => dialog.shadowRoot?.querySelector<HTMLButtonElement>('[data-close]');
    await expect.poll(closeButton).toBeTruthy();
    field.addEventListener('focus', () => closeButton()?.click(), { once: true });

    let activeOpening: number | undefined;
    const opened: number[] = [];
    const requests: number[] = [];
    dialog.addEventListener('ki-open', (event) => {
      activeOpening = (event as CustomEvent<{ openingId: number }>).detail.openingId;
      opened.push(activeOpening);
    });
    dialog.addEventListener('ki-close', (event) => {
      const { openingId, phase } = (event as CustomEvent<{ openingId: number; phase?: string }>)
        .detail;
      if (openingId === activeOpening && phase === 'request' && event.cancelable) {
        requests.push(openingId);
        if (veto) event.preventDefault();
      }
    });

    await dialog.show();
    expect(opened).toHaveLength(1);
    expect(requests).toEqual(opened);
    expect(part(dialog, 'dialog').matches(':modal')).toBe(veto);
    expect(dialog.open).toBe(veto);
  },
);

it.each([
  ['Escape', async () => userEvent.keyboard('{Escape}')],
  [
    'close button',
    async () => {
      (dismiss().element() as HTMLElement).focus();
      await userEvent.keyboard('{Enter}');
    },
  ],
] as const)(
  'S8 %s returns focus and emits exactly one accepted dismissal',
  async (_via, activate) => {
    const dialog = mount('always');
    const listener = vi.fn();
    dialog.addEventListener('ki-close', listener);
    await openDialog();
    await activate();

    await expect.element(modal()).not.toBeInTheDocument();
    await expect.element(trigger()).toHaveFocus();
    await expect.poll(() => dialog.open).toBe(false);
    await settleEntryMotion();
    expect(listener).toHaveBeenCalledTimes(1);
  },
);

it('S9 reaches the header and wraps Tab in both directions', async () => {
  mount('always', 'Save');
  await openDialog();
  await expect.element(field()).toHaveFocus();
  await expect.element(confirm()).toBeVisible();
  const closeButton = dismiss().element() as HTMLElement;
  const confirmButton = confirm().element() as HTMLElement;
  // Some WebKit configurations omit buttons from sequential navigation
  // unless the native controls themselves specify tabindex.
  closeButton.tabIndex = 0;
  confirmButton.tabIndex = 0;

  await userEvent.tab();
  await expect.poll(() => hasShadowFocus(closeButton)).toBe(true);
  await userEvent.tab({ shift: true });
  await expect.element(field()).toHaveFocus();
  await userEvent.tab({ shift: true });
  await expect.poll(() => hasShadowFocus(confirmButton)).toBe(true);
});

it('S6 S7 S9 the first Shift+Tab reaches a footer action added as the dialog opens', async () => {
  const dialog = mount('always');
  await expect
    .poll(() => dialog.shadowRoot?.querySelector<HTMLElement>('[part="footer"]')?.hidden)
    .toBe(true);
  const footer = part(dialog, 'footer');
  const record = Object.assign(document.createElement('button'), {
    autofocus: true,
    slot: 'footer',
    tabIndex: 0,
    textContent: 'Record',
  });
  const heldFrames: FrameRequestCallback[] = [];
  const frame = vi
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => heldFrames.push(callback));
  try {
    dialog.append(record);
    dialog.open = true;

    expect(part(dialog, 'dialog').matches(':modal')).toBe(true);
    expect.soft(footer.hidden).toBe(false);
    expect.soft(document.activeElement).toBe(record);
    const close = dismiss().element() as HTMLElement;
    close.focus();
    expect(hasShadowFocus(close)).toBe(true);
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(record);
  } finally {
    frame.mockRestore();
    for (const callback of heldFrames) requestAnimationFrame(callback);
  }
});

it('S7 S9 Shift+Tab reaches the last body control after the footer action loses its slot', async () => {
  const dialog = mount('always');
  const notes = Object.assign(document.createElement('input'), { tabIndex: 0 });
  notes.setAttribute('aria-label', 'Notes');
  const record = Object.assign(document.createElement('button'), {
    slot: 'footer',
    tabIndex: 0,
    textContent: 'Record',
  });
  dialog.append(notes, record);
  await openDialog();
  await expect.element(page.getByRole('button', { name: 'Record' })).toBeVisible();

  record.slot = 'unmatched';
  expect(record.assignedSlot).toBeNull();
  await expect.poll(() => part(dialog, 'footer').hidden).toBe(true);

  const close = dismiss().element() as HTMLElement;
  close.focus();
  expect(hasShadowFocus(close)).toBe(true);
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(notes);
});

it('S7 S9 visits a focusable shadow host whose inner button is hidden', async () => {
  const dialog = mount('always');
  const host = Object.assign(document.createElement('div'), { tabIndex: 0 });
  host.attachShadow({ mode: 'open' }).innerHTML =
    '<span>Details</span><div hidden><button type="button">Unavailable</button></div>';
  dialog.append(host);
  await openDialog();
  await expect.element(field()).toHaveFocus();

  await userEvent.tab();
  expect(document.activeElement).toBe(host);
  await userEvent.tab();
  expect(hasShadowFocus(dismiss().element())).toBe(true);
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(host);
});

it('S7 S9 Shift+Tab wraps to an offscreen action in a content-visibility auto section', async () => {
  const dialog = mount('always');
  const spacer = document.createElement('div');
  spacer.style.blockSize = '500vh';
  const section = document.createElement('section');
  section.style.contentVisibility = 'auto';
  section.style.containIntrinsicBlockSize = '2rem';
  const save = Object.assign(document.createElement('button'), {
    tabIndex: 0,
    textContent: 'Save',
  });
  section.append(save);
  dialog.append(spacer, section);
  await openDialog();

  const close = dismiss().element() as HTMLElement;
  close.focus();
  await expect.poll(() => save.checkVisibility({ contentVisibilityAuto: true })).toBe(false);
  expect(hasShadowFocus(close)).toBe(true);
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(save);
});

it('S7 S9 reaches a visible shadow button inside a hidden focusable host', async () => {
  const dialog = mount('always');
  const host = Object.assign(document.createElement('div'), { tabIndex: 0 });
  host.style.visibility = 'hidden';
  const button = Object.assign(document.createElement('button'), {
    tabIndex: 0,
    textContent: 'Details',
  });
  button.style.visibility = 'visible';
  host.attachShadow({ mode: 'open' }).append(button);
  dialog.append(host);
  await openDialog();
  await expect.element(field()).toHaveFocus();

  await userEvent.tab();
  expect(hasShadowFocus(button)).toBe(true);
  await userEvent.tab();
  expect(hasShadowFocus(dismiss().element())).toBe(true);
  await userEvent.tab({ shift: true });
  expect(hasShadowFocus(button)).toBe(true);
});

it('S7 S9 S16 reaches an image-map link and wraps in both directions', async () => {
  const dialog = mount('always');
  const diagram = document.createElement('div');
  diagram.innerHTML = `
    <img alt="Venue map" width="64" height="64" usemap="#venue"
      src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAJklEQVR42mNIKFmBFblFtGBFDKMaaKKhZ84RrMjEKQUrGtVAEw0AykRZEK3RLr0AAAAASUVORK5CYII=">
    <map name="venue">
      <area alt="Hall" shape="rect" coords="0,0,64,64" href="#hall" tabindex="0">
    </map>`;
  dialog.append(diagram);
  await diagram.querySelector('img')?.decode();
  await openDialog();
  await expect.element(field()).toHaveFocus();

  const hall = diagram.querySelector('area');
  await userEvent.tab();
  expect(document.activeElement).toBe(hall);
  await userEvent.tab();
  expect(hasShadowFocus(dismiss().element())).toBe(true);
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(hall);
});

it('S16 follows the final tabindex in a shadow scope when wrapping to and from the header', async () => {
  const dialog = mount('always');
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'open' });
  const firstInScope = Object.assign(document.createElement('button'), {
    tabIndex: 1,
    textContent: 'First in scope',
  });
  const secondInScope = Object.assign(document.createElement('button'), {
    tabIndex: 2,
    textContent: 'Second in scope',
  });
  const lastInScope = Object.assign(document.createElement('button'), {
    tabIndex: 0,
    textContent: 'Last in scope',
  });
  root.append(secondInScope, lastInScope, firstInScope);
  dialog.append(host);
  await openDialog();
  const close = dismiss().element() as HTMLElement;
  close.focus();

  await userEvent.tab({ shift: true });
  expect(hasShadowFocus(lastInScope)).toBe(true);
  await userEvent.tab({ shift: true });
  expect(hasShadowFocus(secondInScope)).toBe(true);
  await userEvent.tab({ shift: true });
  expect(hasShadowFocus(firstInScope)).toBe(true);
  await userEvent.tab();
  expect(hasShadowFocus(secondInScope)).toBe(true);
  await userEvent.tab();
  expect(hasShadowFocus(lastInScope)).toBe(true);
  await userEvent.tab();
  expect(hasShadowFocus(close)).toBe(true);
});

it('S7 S9 Shift+Tab skips an action that loses its slot inside a footer layout', async () => {
  const dialog = mount('always');
  const layout = Object.assign(document.createElement('div'), { slot: 'footer' });
  layout.attachShadow({ mode: 'open' }).innerHTML = '<slot name="action"></slot>';
  const record = Object.assign(document.createElement('button'), {
    slot: 'action',
    tabIndex: 0,
    textContent: 'Record',
  });
  layout.append(record);
  dialog.append(layout);
  await openDialog();
  await expect.element(page.getByRole('button', { name: 'Record' })).toBeVisible();

  record.slot = 'unexposed';
  expect(record.assignedSlot).toBeNull();
  expect(part(dialog, 'footer').hidden).toBe(false);

  const close = dismiss().element() as HTMLElement;
  close.focus();
  expect(hasShadowFocus(close)).toBe(true);
  await userEvent.tab({ shift: true });
  await expect.element(field()).toHaveFocus();
});

it.each(['hidden', 'inert'])(
  'S7 S9 Shift+Tab skips a footer action under a %s ancestor',
  async (attribute) => {
    const dialog = mount('always');
    const footer = document.createElement('div');
    footer.slot = 'footer';
    footer.innerHTML = `<button tabindex="0">Record</button><div ${attribute}><button tabindex="0">Unavailable</button></div>`;
    dialog.append(footer);
    await openDialog();
    const close = dismiss().element() as HTMLElement;
    close.focus();
    expect(hasShadowFocus(close)).toBe(true);
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(footer.querySelector('button'));
  },
);

it.each(['never', 'always'] as const)(
  'S10 confirmation in %s signals without submitting or closing',
  async (mode) => {
    const dialog = mount(mode, 'Save');
    const listener = vi.fn();
    const submit = vi.fn((event: Event) => {
      event.preventDefault();
    });
    dialog.querySelector('form')?.addEventListener('submit', submit);
    document.body.addEventListener('ki-confirm', listener, { once: true });
    await openDialog();
    expect(confirm().element()).toHaveAttribute('type', 'button');
    await confirm().click();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[0]).toMatchObject({
      target: dialog,
      bubbles: true,
      composed: true,
    });
    expect(submit).not.toHaveBeenCalled();
    await expect.element(modal()).toBeVisible();
  },
);

it('S12 shows the named modal, header and close focus indicator in forced colors', async () => {
  await browserCommands.emulateForcedColors('active');
  try {
    expect(matchMedia('(forced-colors: active)').matches).toBe(true);
    const dialog = mount('always', 'Save');
    await openDialog();
    await expect.element(dismiss()).toBeVisible();
    await expect.element(confirm()).toBeVisible();
    await expect.element(field()).toHaveFocus();

    const closeButton = dismiss().element() as HTMLElement;
    closeButton.tabIndex = 0;
    (confirm().element() as HTMLElement).tabIndex = 0;
    await userEvent.tab();
    await expect.poll(() => hasShadowFocus(closeButton)).toBe(true);
    const style = getComputedStyle(closeButton);
    expect(style.outlineStyle).not.toBe('none');
    expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThan(0);
    expect(getComputedStyle(part(dialog, 'header')).borderBlockEndStyle).toBe('solid');
  } finally {
    await browserCommands.emulateForcedColors(null);
  }
});

it('S13 places the close control at inline start under RTL', async () => {
  document.documentElement.dir = 'rtl';
  mount('always', 'Save');
  await openDialog();
  await expect.element(dismiss()).toBeVisible();
  await expect.element(confirm()).toBeVisible();

  expect(dismiss().element().getBoundingClientRect().left).toBeGreaterThan(
    confirm().element().getBoundingClientRect().right,
  );
});

it.each([
  ['onmars', 'light'],
  ['onmars', 'dark'],
  ['material3', 'light'],
  ['material3', 'dark'],
] as const)('S15 applies %s %s palette and title type at both widths', async (theme, scheme) => {
  document.documentElement.setAttribute('data-ki-theme', theme);
  document.documentElement.setAttribute('data-ki-color-scheme', scheme);
  await page.viewport(360, 650);
  const dialog = mount('compact', 'Save');
  await openDialog();
  await expect.poll(() => fillsViewport(dialog)).toBe(true);

  const headingTypography =
    theme === 'onmars'
      ? {
          family: /^["']?Instrument Sans["']?, system-ui, sans-serif$/u,
          size: '18px',
          weight: '700',
        }
      : { family: /^["']?Roboto["']?, system-ui, sans-serif$/u, size: '22px', weight: '500' };
  const assertHeadingTypography = () => {
    const style = getComputedStyle(part(dialog, 'heading'));
    expect(style.fontFamily).toMatch(headingTypography.family);
    expect(style.fontSize).toBe(headingTypography.size);
    expect(style.fontWeight).toBe(headingTypography.weight);
  };
  assertHeadingTypography();

  const surface = part(dialog, 'dialog');
  const expected = document.createElement('div');
  expected.style.backgroundColor = 'var(--ki-dialog-fullscreen-bg)';
  dialog.after(expected);
  const fill = getComputedStyle(expected).backgroundColor;
  expected.remove();
  expect(fill).not.toBe('rgba(0, 0, 0, 0)');
  expect(getComputedStyle(surface).backgroundColor).toBe(fill);
  expect(getComputedStyle(surface).backgroundImage).toBe('none');
  await expect.element(confirm()).toBeVisible();

  await page.viewport(1024, 650);
  await expect.poll(() => dialog.shadowRoot?.querySelector('[part~="header"]')).toBeNull();
  await expect.poll(() => fillsViewport(dialog)).toBe(false);
  assertHeadingTypography();
  await expect.element(confirm()).toBeVisible();
  expect(part(dialog, 'footer').querySelector('ki-button')).toHaveAttribute('variant', 'primary');
});
