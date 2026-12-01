// @spec:264-kimen-animation-foundation
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import { caption, changed, input, marker, mount } from './fixture.js';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';

beforeAll(() => {
  defineCustomElement();
});
afterEach(() => {
  document.body.replaceChildren();
});

function stylesheet(css: string): void {
  const style = document.createElement('style');
  style.textContent = css;
  document.body.append(style);
}

it('S3 S4 uses Space on Next step, reports the caption and retains visible focus', async () => {
  stylesheet(base);
  const scene = await mount();
  const next = page.getByRole('button', { name: 'Next step' });
  await next.click(); // Return to the intro while the control still owns focus.
  await scene.pause();
  await scene.seek(0);
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}{Tab}');
  await expect.element(next).toHaveFocus();
  await userEvent.keyboard(' ');
  await expect.element(page.getByRole('img', { name: 'Process' })).toBeVisible();
  expect(caption(scene)).toBe('The code gets built');
  expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(
    'The code gets built',
  );
  expect(scene.shadowRoot?.querySelector('[aria-current="step"]')?.textContent).toBe('Step 2');
  await expect.element(next).toHaveFocus();
  expect(getComputedStyle(scene.shadowRoot?.activeElement ?? scene).outlineStyle).toBe('solid');
});

it('S2 clears the stage on malformed replacement, then accepts direct script text', async () => {
  const scene = await mount();
  const script = document.createElement('script');
  script.type = 'application/json';
  script.textContent = JSON.stringify(input);
  scene.append(script);
  scene.spec = 'invalid JSON';
  await expect.element(page.getByRole('alert')).toHaveTextContent('spec must be valid JSON');
  await expect.element(page.getByRole('img')).not.toBeInTheDocument();
  scene.removeAttribute('spec');
  Reflect.set(scene, 'spec', undefined);
  await expect.element(page.getByRole('img', { name: 'Process' })).toBeVisible();
});

it('S5 S9 S11 samples an explicit transfer time and restores it after a backward seek', async () => {
  const scene = await mount();
  await scene.seek(4.5);
  const first = scene.shadowRoot?.querySelector('svg')?.innerHTML;
  expect(marker(scene)).toBeGreaterThan(244);
  expect(marker(scene)).toBeLessThan(398);
  expect(caption(scene)).toBe('The build gets tested');
  await scene.seek(7);
  expect(marker(scene)).toBeCloseTo(552);
  await scene.seek(4.5);
  expect(scene.shadowRoot?.querySelector('svg')?.innerHTML).toBe(first);
  const svg = scene.shadowRoot?.querySelector('svg');
  expect(svg?.getAnimations({ subtree: true })).toEqual([]);
  expect(svg?.querySelector('animate, animateMotion, animateTransform, set')).toBeNull();
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => {
      resolve();
    }),
  );
  expect(scene.shadowRoot?.querySelector('svg')?.innerHTML).toBe(first);
  scene.motion = 'reduced';
  await changed(() => marker(scene) === 398);
  expect(caption(scene)).toBe('The build gets tested');
});

it('S6 S7 live theme and part overrides preserve a paused frame', async () => {
  stylesheet(base + material3);
  const wrapper = document.createElement('div');
  document.body.append(wrapper);
  const scene = await mount(input, wrapper);
  await scene.seek(2.199);
  const build = scene.shadowRoot?.querySelector('[part="b1"] rect');
  const test = scene.shadowRoot?.querySelector('[part="b2"] rect');
  if (!build || !test) throw new Error('Missing node parts');
  const fill = getComputedStyle(build).fill;
  wrapper.setAttribute('data-ki-theme', 'material3');
  wrapper.setAttribute('data-ki-color-scheme', 'dark');
  await changed(
    () =>
      getComputedStyle(scene.shadowRoot?.querySelector('[part="b1"] rect') ?? scene).fill !== fill,
  );
  expect(marker(scene)).toBeCloseTo(90);
  expect(caption(scene)).toBe('Code is ready');
  const activeTest = scene.shadowRoot?.querySelector('[part="b2"] rect');
  if (!activeTest) throw new Error('Missing themed node');
  const unaffected = getComputedStyle(activeTest).fill;
  stylesheet('ki-scene-process::part(b1) { --ki-scene-node: rgb(20, 40, 60); }');
  expect(getComputedStyle(scene.shadowRoot?.querySelector('[part="b1"] rect') ?? scene).fill).toBe(
    'rgb(20, 40, 60)',
  );
  expect(getComputedStyle(activeTest).fill).toBe(unaffected);
});

it('S1 S8 S10 shows the selected caption and final marker as each step completes', async () => {
  const scene = await mount();
  scene.style.setProperty('--ki-scene-tempo', '0.25');
  scene.style.setProperty('--ki-scene-hold', '0');
  await scene.goToStep(2);
  await changed(
    () =>
      marker(scene) === 398 && scene.shadowRoot?.querySelector('button')?.textContent === 'Play',
  );
  expect(caption(scene)).toBe('The build gets tested');
  await scene.seek(0);
  const received: string[] = [];
  scene.addEventListener('ki-step', (event) => {
    received.push((event as CustomEvent<{ say: string }>).detail.say);
  });
  const done = new Promise<void>((resolve) => {
    scene.addEventListener(
      'ki-end',
      () => {
        resolve();
      },
      { once: true },
    );
  });
  await scene.play();
  await done;
  expect(received).toEqual(input.say.slice(1));
  expect(caption(scene)).toBe('Process complete');
  expect(marker(scene)).toBeCloseTo(552);
});

it('S14 fits six long RTL nodes with the caption and stable target width', async () => {
  stylesheet(base);
  const parent = document.createElement('div');
  parent.dir = 'rtl';
  parent.lang = 'ar';
  parent.style.inlineSize = '320px';
  document.body.append(parent);
  const scene = await mount(
    {
      ...input,
      data: {
        items: Array.from({ length: 6 }, () => ({
          label: 'شرح مفصل لخطوات هذه العملية الطويلة',
          note: 'ملاحظة أدناه',
        })),
      },
      say: ['واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'تم'],
    },
    parent,
  );
  scene.style.setProperty('--ki-scene-tempo', '0.25');
  scene.style.setProperty('--ki-scene-hold', '0');
  const captions = [caption(scene)];
  scene.addEventListener('ki-step', (event) => {
    captions.push((event as CustomEvent<{ say: string }>).detail.say);
  });
  const done = new Promise<void>((resolve) => {
    const complete = () => {
      resolve();
    };
    scene.addEventListener('ki-end', complete, { once: true });
  });
  await scene.play();
  await done;
  expect(captions).toEqual(['واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'تم']);
  const boxes = Array.from(scene.shadowRoot?.querySelectorAll('[part^="b"] rect') ?? []);
  expect(boxes).toHaveLength(6);
  expect(
    boxes.every((box) => box.getBoundingClientRect().right <= parent.getBoundingClientRect().right),
  ).toBe(true);
  expect(caption(scene)).toBe('تم');
});

it('rebuilds the authored text at the same paused time when its font finishes loading', async () => {
  stylesheet(base);
  const parent = document.createElement('div');
  parent.style.setProperty('--ki-scene-font-body', 'Late Scene Font, serif');
  document.body.append(parent);
  const scene = await mount(input, parent);
  await scene.seek(4.5);
  const start = marker(scene);
  const alternate = new FontFace('Late Scene Font', `url(${fontUrl})`, { weight: '100 900' });
  const box = () => scene.shadowRoot?.querySelector('[part="b1"]');
  const before = box();
  expect(before).toBeDefined();
  document.fonts.add(alternate);
  try {
    await alternate.load();
    await changed(() => box() !== before);
    expect(marker(scene)).toBe(start);
    expect(caption(scene)).toBe('The build gets tested');
  } finally {
    document.fonts.delete(alternate);
  }
});

it('S15 S17 freezes the offscreen transfer while a second scene keeps the clock running', async () => {
  const scene = await mount();
  const running = await mount();
  await scene.seek(4.5);
  const position = marker(scene);
  scene.style.position = 'fixed';
  scene.style.insetBlockStart = '-2000px';
  const elapsed = new Promise<void>((resolve) => {
    running.addEventListener(
      'ki-step',
      () => {
        resolve();
      },
      { once: true },
    );
  });
  await Promise.all([scene.play(), running.play()]);
  await elapsed;
  expect(marker(scene)).toBe(position);
  expect(caption(scene)).toBe('The build gets tested');
  scene.style.insetBlockStart = '0px';
  await changed(() => marker(scene) > position);
  expect(marker(scene)).toBeLessThan(398);
  expect(caption(scene)).toBe('The build gets tested');
});
