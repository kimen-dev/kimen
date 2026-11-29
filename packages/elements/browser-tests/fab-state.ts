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

export function tokenColor(control: HTMLElement, token: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  probe.style.position = 'absolute';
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
    await expect
      .poll(() => paint(control).backgroundColor)
      .toBe(tokenColor(control, `${stem}-active-bg`));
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
  { override = false, raises = true } = {},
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
      await expect
        .poll(() => paint(control).backgroundColor)
        .toBe(tokenColor(control, `${stem}-hover-bg`));
      expectState(control, stem, 'hover');
      expect(paint(control).backgroundImage).not.toBe(rest.backgroundImage);
      const shadow = expect.poll(() => paint(control).boxShadow);
      if (raises) await shadow.not.toBe(rest.boxShadow);
      else await shadow.toBe(rest.boxShadow);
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

export async function expectFabHoverPaint(
  control: HTMLElement,
  fill: string,
  hoverElevation: 'e2' | 'e3',
): Promise<void> {
  const probe = document.createElement('span');
  probe.style.position = 'absolute';
  control.append(probe);
  try {
    await parkPointer();
    await browser.emulateReducedMotion('reduce');
    probe.style.boxShadow = 'var(--ki-elevation-e2)';
    expect(paint(control).boxShadow).toBe(getComputedStyle(probe).boxShadow);
    if (!matchMedia('(hover: hover)').matches) return;

    await userEvent.hover(control);
    probe.style.boxShadow = `var(--ki-elevation-${hoverElevation})`;
    expect(paint(control).boxShadow).toBe(getComputedStyle(probe).boxShadow);
    expect(paint(control).backgroundColor).toBe(tokenColor(control, fill));
  } finally {
    probe.remove();
    await browser.emulateReducedMotion(null);
  }
}

export async function expectFabKeyboardPress(
  control: HTMLElement,
  stem: string,
  motion: 'reduce' | 'no-preference' = 'reduce',
): Promise<void> {
  try {
    await parkPointer();
    await browser.emulateReducedMotion(motion);
    control.focus();
    const rest = paint(control);
    await userEvent.keyboard('{ >}');
    await expect
      .poll(() => paint(control).backgroundColor)
      .toBe(tokenColor(control, `${stem}-active-bg`));
    expectState(control, stem, 'active');
    expect(paint(control).backgroundImage).not.toBe(rest.backgroundImage);
    if (motion === 'reduce') expect(paint(control).transform).toBe('none');
    else await expect.poll(() => paint(control).transform).toBe('matrix(0.98, 0, 0, 0.98, 0, 0)');
  } finally {
    try {
      await userEvent.keyboard('{/ }');
    } finally {
      await browser.emulateReducedMotion(null);
    }
  }
}

function channels(color: string): number[] {
  const values = color.match(/[\d.]+/gu)?.map(Number) ?? [];
  if (values.length < 3) throw new Error(`Unparsed color ${color}`);
  return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0, values[3] ?? 1];
}

/** WCAG relative luminance of a layer composited over an opaque fill. */
export function layeredLuminance(layer: string, fill: string): number {
  const [lr = 0, lg = 0, lb = 0, alpha = 1] = channels(layer);
  const [fr = 0, fg = 0, fb = 0] = channels(fill);
  const [r = 0, g = 0, b = 0] = [
    [lr, fr],
    [lg, fg],
    [lb, fb],
  ].map(([top = 0, bottom = 0]) => {
    const value = (alpha * top + (1 - alpha) * bottom) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
