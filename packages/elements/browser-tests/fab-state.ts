import { expect } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { parkPointer } from './axe';

const browser = commands as unknown as {
  emulateReducedMotion: (motion: 'reduce' | 'no-preference' | null) => Promise<void>;
};

function paint(control: HTMLElement) {
  const { backgroundColor, backgroundImage, boxShadow, transform } = getComputedStyle(control);
  return { backgroundColor, backgroundImage, boxShadow, transform };
}

function tokenColor(control: HTMLElement, token: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  control.append(probe);
  try {
    return getComputedStyle(probe).color;
  } finally {
    probe.remove();
  }
}

function expectState(control: HTMLElement, stem: string, state: 'hover' | 'active'): void {
  const { backgroundColor, backgroundImage } = paint(control);
  const overlay = tokenColor(control, `${stem}-${state}-overlay`);
  expect(backgroundColor).toBe(tokenColor(control, `${stem}-${state}-bg`));
  expect(backgroundImage).toContain(`linear-gradient(${overlay}, ${overlay})`);
}

/** Read the native control during a real mouse press, before the click releases it. */
async function expectHeld(control: HTMLElement, stem: string, motion: 'reduce' | 'no-preference') {
  const down = new Promise<void>((resolve) => {
    control.addEventListener(
      'pointerdown',
      () => {
        resolve();
      },
      { once: true },
    );
  });
  const release = userEvent.click(control, { delay: 500 }).then(() => undefined);
  try {
    await Promise.race([down, release]);
    await expect.poll(() => control.matches(':active')).toBe(true);
    expectState(control, stem, 'active');
    await expect
      .poll(() => paint(control).transform)
      .toBe(motion === 'reduce' ? 'none' : 'matrix(0.98, 0, 0, 0.98, 0, 0)');
  } finally {
    await release;
  }
}

export async function expectFabStates(
  control: HTMLElement,
  stem: string,
  motion: 'reduce' | 'no-preference',
  override = false,
): Promise<void> {
  try {
    await parkPointer();
    await browser.emulateReducedMotion(motion);
    if (override) {
      const host = (control.getRootNode() as ShadowRoot).host as HTMLElement;
      host.style.setProperty(`${stem}-hover-bg`, 'rgb(20 40 60)');
      host.style.setProperty(`${stem}-active-bg`, 'rgb(30 50 70)');
      host.style.setProperty(`${stem}-hover-overlay`, 'rgb(255 255 255 / 0.1)');
      host.style.setProperty(`${stem}-active-overlay`, 'rgb(255 255 255 / 0.2)');
    }
    const rest = paint(control);
    if (matchMedia('(hover: hover)').matches) {
      await userEvent.hover(control);
      expectState(control, stem, 'hover');
      expect(paint(control).backgroundImage).not.toBe(rest.backgroundImage);
      await expect.poll(() => paint(control).boxShadow).not.toBe(rest.boxShadow);
      expect(paint(control).transform).toBe('none');
    }
    expect(tokenColor(control, `${stem}-hover-overlay`)).not.toBe(
      tokenColor(control, `${stem}-active-overlay`),
    );
    await expectHeld(control, stem, motion);
  } finally {
    await browser.emulateReducedMotion(null);
  }
}
