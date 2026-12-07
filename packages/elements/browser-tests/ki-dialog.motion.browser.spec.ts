import material3Css from '@kimen/tokens/css/material3?raw';
// @spec:012-ki-dialog
// @spec:126-fullscreen-dialog
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { defineCustomElement } from '../dist/components/ki-dialog.js';

type KiDialogElement = HTMLElement & {
  heading: string;
  open: boolean;
  show: () => Promise<void>;
  close: () => Promise<void>;
};

const browserCommands = commands as unknown as {
  emulateReducedMotion: (reducedMotion: 'reduce' | 'no-preference' | null) => Promise<void>;
};

beforeAll(async () => {
  await browserCommands.emulateReducedMotion('reduce');
  defineCustomElement();

  const style = document.createElement('style');
  style.textContent = `${tokensCss}\n${material3Css}`;
  document.head.append(style);
});

afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('data-ki-theme');
});

async function mount(): Promise<KiDialogElement> {
  document.documentElement.setAttribute('data-ki-theme', 'material3');
  const el = document.createElement('ki-dialog') as KiDialogElement;
  el.heading = 'Delete account?';
  el.innerHTML = '<p>This action permanently deletes your account.</p>';
  document.body.append(el);
  await customElements.whenDefined('ki-dialog');
  await new Promise((resolve) => requestAnimationFrame(resolve));
  return el;
}

function internalDialog(el: KiDialogElement): HTMLDialogElement {
  const dialog = el.shadowRoot?.querySelector('dialog');
  expect(dialog).toBeInstanceOf(HTMLDialogElement);
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new Error('ki-dialog did not render a native dialog');
  }
  return dialog;
}

describe('ki-dialog with reduced motion', () => {
  it('S14 suppresses material3 open transitions under reduced motion', async () => {
    const el = await mount();

    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    await el.show();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    const styles = getComputedStyle(internalDialog(el));
    expect(el.open).toBe(true);
    expect(styles.transitionDuration).toBe('0s');
    expect(styles.opacity).toBe('1');
  });
});

it('S11 opens a fullscreen dialog without motion when reduced motion is preferred', async () => {
  const el = await mount();
  el.setAttribute('fullscreen', 'always');
  await el.show();

  const dialog = internalDialog(el);
  await expect.poll(() => dialog.matches(':modal')).toBe(true);
  const styles = getComputedStyle(dialog);
  expect(styles.transitionDuration).toBe('0s');
  expect(styles.animationName).toBe('none');
  expect(styles.opacity).toBe('1');
  await expect
    .poll(
      () =>
        Math.abs(dialog.getBoundingClientRect().width - document.documentElement.clientWidth) < 0.5,
    )
    .toBe(true);
});

it('S14 S25 finishes the outgoing transition before presenting the requested reopening', async () => {
  await browserCommands.emulateReducedMotion('no-preference');
  try {
    const el = await mount();
    const modal = internalDialog(el);
    const opened: number[] = [];
    el.addEventListener('ki-open', (event) => {
      opened.push((event as CustomEvent<{ openingId: number }>).detail.openingId);
    });
    const nativeClosed = new Promise<Animation[]>((resolve) => {
      modal.addEventListener(
        'close',
        () => {
          const leaving = modal.getAnimations();
          for (const animation of leaving) animation.pause();
          el.open = true;
          resolve(leaving);
        },
        { once: true },
      );
    });
    await el.show();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await Promise.all(modal.getAnimations().map((animation) => animation.finished));
    const closed = el.close();
    const leaving = await nativeClosed;
    // Without CSS overlay the UA removes the dialog from the top layer
    // immediately. The close and reopen must still report in order.
    if (CSS.supports('overlay', 'auto')) {
      expect(leaving.length).toBeGreaterThan(0);
      expect(modal.open).toBe(false);
      expect(opened).toEqual([1]);
      for (const animation of leaving) animation.finish();
    } else {
      expect(leaving).toHaveLength(0);
    }
    await closed;
    expect(modal.matches(':modal')).toBe(true);
    await expect.poll(() => opened).toEqual([1, 2]);
  } finally {
    await browserCommands.emulateReducedMotion('reduce');
  }
});
