// A veto of ki-close has to survive repeated, real Escape presses. Chrome stops
// letting `cancel` be prevented without a new activation in between, so the key
// is taken in keydown, and a close request that arrives anyway is undone.
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineCustomElement as defineDialog } from '../dist/components/ki-dialog.js';
import { defineCustomElement as defineDrawer } from '../dist/components/ki-drawer.js';
import { defineCustomElement as definePopover } from '../dist/components/ki-popover.js';
import { parkPointer, settleEntryMotion } from './axe';

type Modal = HTMLElement & { open: boolean; show: () => Promise<void> };

beforeAll(() => {
  defineDialog();
  defineDrawer();
  definePopover();
  const style = document.createElement('style');
  style.textContent = tokensCss;
  document.head.append(style);
});

afterEach(async () => {
  document.body.replaceChildren();
  await parkPointer();
});

const variants = [
  ['fullscreen dialog', 'ki-dialog', { fullscreen: 'always' }],
  ['modal drawer', 'ki-drawer', {}],
  ['non-modal drawer', 'ki-drawer', { modal: 'false' }],
] as const;

function mount(tag: string, attributes: Readonly<Record<string, string>> = {}) {
  const opener = document.createElement('button');
  opener.textContent = 'Open';
  const modal = document.createElement(tag) as Modal;
  modal.setAttribute('heading', 'Draft');
  for (const [name, value] of Object.entries(attributes)) {
    if (name === 'modal') Object.assign(modal, { modal: value !== 'false' });
    else modal.setAttribute(name, value);
  }
  modal.innerHTML = '<label>Title <input></label>';
  opener.addEventListener('click', () => void modal.show());
  const reasons: string[] = [];
  modal.addEventListener('ki-close', (event) => {
    // A popover inside reports its own ki-close through the same ancestor.
    if (event.target !== modal) return;
    reasons.push((event as CustomEvent<{ reason: string }>).detail.reason);
    event.preventDefault();
  });
  document.body.append(opener, modal);
  return { modal, opener, reasons };
}

function surface(modal: Modal): HTMLDialogElement {
  const dialog = modal.shadowRoot?.querySelector('dialog');
  if (!dialog) throw new Error('No native dialog');
  return dialog;
}

async function openByClick(modal: Modal): Promise<void> {
  await userEvent.click(page.getByRole('button', { name: 'Open' }));
  await expect.poll(() => surface(modal).open).toBe(true);
  await settleEntryMotion();
  await expect
    .poll(() => document.activeElement === modal || modal.contains(document.activeElement))
    .toBe(true);
}

const frames = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

async function pressThrice(): Promise<void> {
  for (let press = 0; press < 3; press += 1) {
    await userEvent.keyboard('{Escape}');
    await frames();
  }
}

describe.each(variants)('%s', (_name, tag, attributes) => {
  it('holds a veto over three Escape presses and reports escape', async () => {
    const { modal, reasons } = mount(tag, attributes);
    await openByClick(modal);
    await userEvent.keyboard('kept');

    await pressThrice();

    expect(reasons).toEqual(['escape', 'escape', 'escape']);
    expect(modal.open).toBe(true);
    expect(surface(modal).open).toBe(true);
    expect(modal.querySelector('input')?.value).toBe('kept');
  });

  it('leaves an Escape that the content has already handled', async () => {
    const { modal, reasons } = mount(tag, attributes);
    modal.querySelector('input')?.addEventListener('keydown', (event) => {
      event.preventDefault();
    });
    await openByClick(modal);

    await pressThrice();

    expect(reasons).toEqual([]);
    expect(surface(modal).open).toBe(true);
  });

  it('gives the first Escape to a popover open inside it', async () => {
    const { modal, reasons } = mount(tag, attributes);
    modal.insertAdjacentHTML(
      'beforeend',
      '<button id="more" type="button">More</button><ki-popover for="more" label="About">Details</ki-popover>',
    );
    await openByClick(modal);
    await userEvent.click(page.getByRole('button', { name: 'More' }));
    const popover = modal.querySelector('ki-popover') as HTMLElement & { open: boolean };
    await expect.poll(() => popover.open).toBe(true);

    await userEvent.keyboard('{Escape}');

    await expect.poll(() => popover.open).toBe(false);
    expect(reasons).toEqual([]);
  });

  it('gives the first Escape to a native auto popover open inside it', async () => {
    const { modal, reasons } = mount(tag, attributes);
    modal.insertAdjacentHTML('beforeend', '<div popover="auto">Hint</div>');
    await openByClick(modal);
    const popover = modal.querySelector<HTMLElement>('[popover]');
    popover?.showPopover();

    await userEvent.keyboard('{Escape}');

    await expect.poll(() => popover?.matches(':popover-open')).toBe(false);
    expect(reasons).toEqual([]);
    expect(surface(modal).open).toBe(true);
  });
});

describe.each(variants.slice(0, 2))('%s as a native modal', (_name, tag, attributes) => {
  it('holds the veto with focus on the body', async () => {
    const { modal, reasons } = mount(tag, attributes);
    await openByClick(modal);
    const active = () => {
      let element = document.activeElement;
      while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
      return element as HTMLElement | null;
    };
    active()?.blur();

    await pressThrice();

    expect(reasons).toEqual(['escape', 'escape', 'escape']);
    expect(surface(modal).open).toBe(true);
  });

  it('asks once for a held key and ignores a composing Escape', async () => {
    const { modal, reasons } = mount(tag, attributes);
    await openByClick(modal);

    await userEvent.keyboard('{Escape>4/}');
    await frames();
    expect(reasons).toEqual(['escape']);

    const composing = new KeyboardEvent('keydown', {
      key: 'Escape',
      isComposing: true,
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    modal.querySelector('input')?.dispatchEvent(composing);
    expect(composing.defaultPrevented).toBe(true);
    expect(reasons).toEqual(['escape']);
    expect(surface(modal).open).toBe(true);
  });

  // A back gesture, or a key the page never lets through, reaches the dialog as
  // `cancel` only, and the second one in a row cannot be canceled.
  it('stays open when a vetoed close request cannot be canceled', async () => {
    const { modal, reasons } = mount(tag, attributes);
    modal.addEventListener('keydown', (event) => {
      event.stopPropagation();
    });
    await openByClick(modal);
    await userEvent.keyboard('kept');

    await pressThrice();
    await frames();

    expect(reasons).toEqual(['escape', 'escape', 'escape']);
    expect(modal.open).toBe(true);
    await expect.poll(() => surface(modal).matches(':modal')).toBe(true);
    expect(modal.querySelector('input')?.value).toBe('kept');
  });
});
