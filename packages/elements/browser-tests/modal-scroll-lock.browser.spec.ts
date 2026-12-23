// The page behind a modal does not scroll, and is left as it was found.
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineCustomElement as definePalette } from '../dist/components/ki-command-palette.js';
import { defineCustomElement as defineDialog } from '../dist/components/ki-dialog.js';
import { defineCustomElement as defineDrawer } from '../dist/components/ki-drawer.js';
import { defineCustomElement as defineLightbox } from '../dist/components/ki-lightbox.js';
import { parkPointer, settleEntryMotion } from './axe';

type Modal = HTMLElement & { open: boolean; modal?: boolean };

const { turnWheel } = commands as unknown as {
  turnWheel: (x: number, y: number, deltaY: number) => Promise<void>;
};
const root = document.documentElement;

beforeAll(() => {
  defineDialog();
  defineDrawer();
  defineLightbox();
  definePalette();
  const style = document.createElement('style');
  style.textContent = tokensCss;
  document.head.append(style);
});

afterEach(async () => {
  document.body.replaceChildren();
  root.removeAttribute('style');
  window.scrollTo(0, 0);
  await parkPointer();
});

function tallPage(): HTMLElement {
  const filler = document.createElement('div');
  filler.style.blockSize = '300vh';
  document.body.append(filler);
  return filler;
}

function mount(tag: string, properties: Record<string, unknown> = {}): Modal {
  const modal = document.createElement(tag) as Modal;
  modal.setAttribute('heading', 'Draft');
  modal.textContent = 'Content';
  Object.assign(modal, properties);
  document.body.append(modal);
  return modal;
}

async function open(modal: Modal): Promise<void> {
  modal.open = true;
  await expect.poll(() => getComputedStyle(root).overflowY).toBe('hidden');
  await settleEntryMotion();
}

const frames = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/** How far a real wheel turn over the corner of the window moves the page. */
async function wheelMoves(): Promise<number> {
  const start = window.scrollY;
  await turnWheel(8, 8, 600);
  await new Promise((resolve) => setTimeout(resolve, 250));
  const moved = window.scrollY - start;
  window.scrollTo(0, start);
  return moved;
}

describe.each([
  ['ki-dialog', {}],
  ['ki-drawer', {}],
  ['ki-lightbox', { items: [{ src: 'data:,', alt: 'Map' }] }],
  ['ki-command-palette', { commands: [{ id: 'a', label: 'Open' }] }],
] as const)('%s', (tag, properties) => {
  it('holds the page still while open and frees it on close', async () => {
    const filler = tallPage();
    const modal = mount(tag, properties);
    window.scrollTo(0, 40);
    const before = filler.getBoundingClientRect();
    await open(modal);

    expect(await wheelMoves()).toBe(0);
    expect(window.scrollY).toBe(40);
    expect(filler.getBoundingClientRect().width).toBe(before.width);
    expect(filler.getBoundingClientRect().left).toBe(before.left);

    modal.open = false;
    await expect.poll(() => getComputedStyle(root).overflowY).not.toBe('hidden');
    expect(root.hasAttribute('style')).toBe(false);
    expect(await wheelMoves()).toBeGreaterThan(0);
  });

  it('frees the page when removed while open', async () => {
    tallPage();
    const modal = mount(tag, properties);
    await open(modal);

    modal.remove();

    await expect.poll(() => getComputedStyle(root).overflowY).toBe('visible');
  });
});

it('keeps the page locked until the last stacked modal closes', async () => {
  tallPage();
  const drawer = mount('ki-drawer');
  const dialog = mount('ki-dialog');
  await open(drawer);
  dialog.open = true;
  await expect.poll(() => dialog.shadowRoot?.querySelector('dialog')?.open).toBe(true);

  drawer.open = false;
  await frames();
  expect(getComputedStyle(root).overflowY).toBe('hidden');

  dialog.open = false;
  await expect.poll(() => getComputedStyle(root).overflowY).toBe('visible');
});

it("leaves the page's own styles alone", async () => {
  tallPage();
  root.style.overflowY = 'scroll';
  const authored = root.getAttribute('style');
  const sheets = document.adoptedStyleSheets.length;
  const dialog = mount('ki-dialog');
  await open(dialog);
  expect(root.getAttribute('style')).toBe(authored);

  dialog.open = false;

  await expect.poll(() => getComputedStyle(root).overflowY).toBe('scroll');
  expect(root.getAttribute('style')).toBe(authored);
  expect(document.adoptedStyleSheets.length).toBe(sheets);
});

it('reserves the room of a scrollbar that takes space', async () => {
  tallPage();
  Object.defineProperty(root, 'clientWidth', {
    configurable: true,
    get: () => window.innerWidth - 15,
  });
  try {
    const dialog = mount('ki-dialog');
    await open(dialog);
    expect(getComputedStyle(root).getPropertyValue('scrollbar-gutter')).toBe('stable');
    dialog.open = false;
    await expect
      .poll(() => getComputedStyle(root).getPropertyValue('scrollbar-gutter'))
      .toBe('auto');
  } finally {
    delete (root as { clientWidth?: number }).clientWidth;
  }
});

it('lets the content of the modal scroll', async () => {
  tallPage();
  const dialog = mount('ki-dialog');
  dialog.innerHTML = '<div style="block-size: 200vh">Long</div>';
  await open(dialog);
  const body = dialog.shadowRoot?.querySelector('[part="body"]');
  const box = body?.getBoundingClientRect();

  await turnWheel((box?.left ?? 0) + 20, (box?.top ?? 0) + 20, 300);

  await expect.poll(() => body?.scrollTop).toBeGreaterThan(0);
  expect(window.scrollY).toBe(0);
});

it('does not lock the page for a non-modal drawer', async () => {
  tallPage();
  const drawer = mount('ki-drawer', { modal: false });
  drawer.open = true;
  await expect.poll(() => drawer.shadowRoot?.querySelector('dialog')?.open).toBe(true);
  await frames();

  expect(getComputedStyle(root).overflowY).toBe('visible');
  expect(await wheelMoves()).toBeGreaterThan(0);
});

it('returns focus to the opener when a non-modal drawer closes', async () => {
  const opener = document.createElement('button');
  opener.textContent = 'Edit';
  document.body.append(opener);
  const drawer = mount('ki-drawer', { modal: false });
  drawer.innerHTML = '<label>Title <input></label>';
  opener.addEventListener('click', () => (drawer.open = true));

  for (const dismiss of [
    () => userEvent.keyboard('{Escape}'),
    () => userEvent.click(page.getByRole('button', { name: 'Close', exact: true })),
  ]) {
    opener.focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => document.activeElement).toBe(drawer.querySelector('input'));

    await dismiss();

    await expect.poll(() => document.activeElement).toBe(opener);
  }
});

it('leaves focus on the page when a non-modal drawer closes from outside', async () => {
  const opener = document.createElement('button');
  const other = document.createElement('input');
  document.body.append(opener, other);
  const drawer = mount('ki-drawer', { modal: false });
  drawer.innerHTML = '<input>';
  opener.focus();
  await (drawer as Modal & { show: () => Promise<void> }).show();
  await expect.poll(() => document.activeElement).toBe(drawer.querySelector('input'));

  other.focus();
  drawer.open = false;
  await frames();

  expect(document.activeElement).toBe(other);
});
