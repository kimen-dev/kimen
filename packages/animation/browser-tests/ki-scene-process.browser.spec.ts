// @spec:264-kimen-animation-foundation
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import { caption, changed, input, marker, mount, settleFrame } from './fixture.js';
import { playThrough, playbackTestTimeout, remainingPlaybackDeadline } from './playback.js';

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
  const next = page.getByRole('button', { name: 'Next step' }).element();
  const timeline = page.getByRole('slider', { name: 'Timeline' }).element() as HTMLInputElement;
  timeline.focus();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  expect(scene.shadowRoot?.activeElement).toBe(next);
  await userEvent.keyboard(' ');
  await expect.element(page.getByRole('img', { name: 'Process' })).toBeVisible();
  expect(caption(scene)).toBe('The code gets built');
  expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(
    'The code gets built',
  );
  await expect
    .element(page.getByRole('button', { name: 'Step 2', exact: true }))
    .toHaveAttribute('aria-current', 'step');
  expect(scene.shadowRoot?.activeElement).toBe(next);
  expect(getComputedStyle(scene.shadowRoot?.activeElement ?? scene).outlineStyle).toBe('solid');
});

it('S22 seeks with End, Home and the arrows while preserving focus and pause', async () => {
  stylesheet(base);
  const scene = await mount();
  scene.timelineLabel = 'Seek explanation';
  scene.stepLabel = 'Beat {step}';
  const slider = page.getByRole('slider', { name: 'Seek explanation' });
  await expect.element(slider).toBeVisible();
  const timeline = slider.element() as HTMLInputElement;
  timeline.focus();

  await userEvent.keyboard('{End}');
  expect(caption(scene)).toBe('Process complete');
  await expect
    .element(page.getByRole('button', { name: 'Beat 5' }))
    .toHaveAttribute('aria-current', 'step');
  expect(scene.shadowRoot?.activeElement).toBe(timeline);
  expect(timeline.valueAsNumber).toBe(Number(timeline.max));

  await userEvent.keyboard('{Home}');
  expect(caption(scene)).toBe('Code is ready');
  expect(timeline.valueAsNumber).toBe(0);
  await userEvent.keyboard('{ArrowRight}');
  expect(timeline.valueAsNumber).toBeGreaterThan(0);
  await userEvent.keyboard('{ArrowLeft}');
  expect(timeline.valueAsNumber).toBe(0);
  await expect.element(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

it('S23 holds seven dots in one compact row and preserves touch targets', async () => {
  stylesheet(base);
  const parent = document.createElement('div');
  parent.dataset['kiDensity'] = 'compact';
  // The shared 320px reflow fixture pads the scene by 16px on either side.
  parent.style.inlineSize = '288px';
  document.body.append(parent);
  await mount(
    {
      ...input,
      data: {
        items: Array.from({ length: 6 }, (_, index) => ({ label: `Stage ${String(index + 1)}` })),
      },
      say: Array.from({ length: 7 }, (_, index) => `Beat ${String(index + 1)}`),
    },
    parent,
  );
  const controls = page.getByRole('group', { name: 'Playback controls' });
  const buttons = controls.getByRole('button').elements();
  const slider = controls.getByRole('slider', { name: 'Timeline' }).element();
  expect(buttons).toHaveLength(10);
  for (const button of buttons) {
    expect(button.textContent).toBe('');
  }
  const current = controls.getByRole('button', { name: 'Step 1', exact: true }).element();
  const other = controls.getByRole('button', { name: 'Step 2', exact: true }).element();
  const currentDot = getComputedStyle(current, '::before');
  const otherDot = getComputedStyle(other, '::before');
  expect(Number.parseFloat(currentDot.inlineSize)).toBeGreaterThan(
    Number.parseFloat(otherDot.inlineSize),
  );
  expect(currentDot.backgroundColor).not.toBe(otherDot.backgroundColor);
  const row = [...buttons, slider];
  const center = (rect: DOMRect) => rect.top + rect.height / 2;
  const first = slider.getBoundingClientRect();
  for (const control of row) {
    const rect = control.getBoundingClientRect();
    expect(center(rect)).toBeCloseTo(center(first), 0);
    expect(rect.width).toBeGreaterThanOrEqual(24);
    expect(rect.height).toBeGreaterThanOrEqual(24);
  }

  parent.dataset['kiDensity'] = 'touch';
  const bounds = parent.getBoundingClientRect();
  for (const control of row) {
    const rect = control.getBoundingClientRect();
    expect(rect.width).toBeGreaterThanOrEqual(44);
    expect(rect.height).toBeGreaterThanOrEqual(44);
    expect(rect.left).toBeGreaterThanOrEqual(bounds.left);
    expect(rect.right).toBeLessThanOrEqual(bounds.right);
  }
});

it('S2 clears the stage on malformed replacement, then accepts direct script text', async () => {
  const scene = await mount();
  const script = document.createElement('script');
  script.type = 'application/json';
  script.textContent = JSON.stringify(input);
  scene.append(script);
  scene.setAttribute('spec', '');
  const diagnostic = () => scene.shadowRoot?.querySelector('[role="alert"] li')?.textContent;
  await changed(() => diagnostic() === 'spec must be valid JSON');
  expect(
    scene.shadowRoot?.querySelector('[part="stage"], [part="controls"], [part="caption"]'),
  ).toBeNull();
  scene.setAttribute('spec', 'invalid JSON');
  await changed(() => diagnostic() === 'spec must be valid JSON');
  scene.removeAttribute('spec');
  await expect.element(page.getByRole('img', { name: 'Process' })).toBeVisible();
  expect(caption(scene)).toBe(input.say[0]);
});

it('S9 S11 samples an explicit transfer time and restores it after a backward seek', async () => {
  const scene = await mount();
  await scene.pause();
  await scene.seek(4.5);
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing stage');
  const first = scenePaintRecords(svg);
  expect(marker(scene)).toBeGreaterThan(244);
  expect(marker(scene)).toBeLessThan(398);
  expect(caption(scene)).toBe('The build gets tested');
  await scene.seek(7);
  expect(marker(scene)).toBeCloseTo(552);
  await scene.seek(4.5);
  expect(scenePaintRecords(svg)).toEqual(first);
  expect(svg.getAnimations({ subtree: true })).toEqual([]);
  expect(svg.querySelector('animate, animateMotion, animateTransform, set')).toBeNull();
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => {
      resolve();
    }),
  );
  expect(scenePaintRecords(svg)).toEqual(first);
  expect(page.getByRole('button', { name: 'Play', exact: true }).query()).not.toBeNull();
});

it(
  'S5 holds every reduced-motion step end and its corresponding caption',
  async () => {
    const scene = await mount();
    scene.style.setProperty('--ki-scene-tempo', '0.25');
    scene.style.setProperty('--ki-scene-hold', '0');
    await commands.emulateReducedMotion('reduce');
    try {
      await changed(() => marker(scene) === 90);
      const visited = [{ marker: marker(scene), caption: caption(scene) }];
      scene.addEventListener('ki-step', () =>
        visited.push({ marker: marker(scene), caption: caption(scene) }),
      );
      await playThrough(scene, async () => {
        await scene.play();
        await changed(() => caption(scene) === input.say[1]);
        expect(marker(scene)).toBe(244);
        await frame();
        expect(marker(scene)).toBe(244);
      });
      expect(visited).toEqual(
        [90, 244, 398, 552, 552].map((x, index) => ({ marker: x, caption: input.say[index] })),
      );
    } finally {
      await commands.emulateReducedMotion(null);
    }
  },
  playbackTestTimeout,
);

function frame(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => {
      resolve();
    }),
  );
}

/**
 * Watches an element the way the scene loop does. IntersectionObserver tells
 * every observer of a document in the same task, after a rendering update, so
 * once this watch sees no area left in the viewport the loop has heard too.
 * On a loaded runner that task can land after the next frame, and until then
 * the loop still lets a playing scene advance.
 */
function viewportWatch(target: Element): { readonly left: boolean } {
  const watch = { left: false };
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.intersectionRatio > 0)) return;
      observer.disconnect();
      watch.left = true;
    },
    { threshold: 1e-7 },
  );
  observer.observe(target);
  return watch;
}

it('S6 S7 live theme and part overrides preserve a paused frame', async () => {
  stylesheet(base + material3);
  const wrapper = document.createElement('div');
  document.body.append(wrapper);
  const scene = await mount(input, wrapper);
  const box = (index: number) => scene.shadowRoot?.querySelector(`[part="b${String(index)}"] rect`);
  await scene.seek(3.899);
  const build = box(1);
  if (!build) throw new Error('Missing Build box');
  const fill = getComputedStyle(build).fill;
  const radius = build.getAttribute('rx');
  wrapper.setAttribute('data-ki-theme', 'material3');
  wrapper.setAttribute('data-ki-color-scheme', 'dark');
  await changed(() => {
    const current = box(1);
    return (
      !!current && getComputedStyle(current).fill !== fill && current.getAttribute('rx') !== radius
    );
  });
  expect(marker(scene)).toBeCloseTo(244);
  expect(caption(scene)).toBe(input.say[1]);
  expect(scene.shadowRoot?.querySelector('input')?.valueAsNumber).toBe(3.899);

  await scene.seek(2.199);
  const test = box(2);
  if (!test) throw new Error('Missing Test box');
  const unaffected = getComputedStyle(test).fill;
  stylesheet('ki-scene-process::part(b1) { --ki-scene-node: rgb(20, 40, 60); }');
  expect(getComputedStyle(box(1) ?? scene).fill).toBe('rgb(20, 40, 60)');
  expect(getComputedStyle(box(2) ?? scene).fill).toBe(unaffected);
});

it(
  'S1 S8 S10 shows the selected caption and final marker as each step completes',
  async () => {
    const scene = await mount();
    scene.style.setProperty('--ki-scene-tempo', '0.25');
    scene.style.setProperty('--ki-scene-hold', '0');
    await scene.goToStep(2);
    await changed(
      () =>
        marker(scene) === 398 &&
        page.getByRole('button', { name: 'Play', exact: true }).query() !== null,
    );
    expect(caption(scene)).toBe('The build gets tested');
    await scene.seek(0);
    scene.style.setProperty('--ki-scene-hold', '1');
    const received: {
      index: number;
      say: string;
      caption: string | null | undefined;
      marker: number;
    }[] = [];
    scene.addEventListener('ki-step', (event) => {
      const detail = (event as CustomEvent<{ index: number; say: string }>).detail;
      received.push({ ...detail, caption: caption(scene), marker: marker(scene) });
    });
    let ends = 0;
    let endStamp = 0;
    scene.addEventListener('ki-end', () => {
      ends += 1;
      endStamp = performance.now();
      expect(caption(scene)).toBe(input.say[4]);
      expect(scene.shadowRoot?.querySelector('input')?.valueAsNumber).toBe(9.2);
    });
    scene.spec = JSON.stringify(input) + '\n';
    await changed(() => received.length === 1);
    expect(received[0]).toMatchObject({ index: 0, say: input.say[0], caption: input.say[0] });
    await scene.play();
    await changed(
      () => scene.shadowRoot?.querySelector('input')?.valueAsNumber === 9.2,
      remainingPlaybackDeadline(scene),
    );
    const finish = performance.now();
    expect(ends).toBe(0);
    await changed(() => ends > 0, remainingPlaybackDeadline(scene));
    await frame();
    expect(endStamp - finish).toBeGreaterThan(150);
    expect(ends).toBe(1);
    expect(received.slice(1)).toEqual(
      input.say.slice(1).map((say, index) => ({
        index: index + 1,
        say,
        caption: say,
        marker: [90, 244, 398, 552][index],
      })),
    );
    expect(caption(scene)).toBe(input.say[4]);
    expect(marker(scene)).toBeCloseTo(552);
  },
  playbackTestTimeout,
);

it('keeps the final frame when a synchronous end listener disables looping', async () => {
  const scene = await mount();
  scene.loop = true;
  scene.style.setProperty('--ki-scene-hold', '0');
  const completed: (string | null | undefined)[] = [];
  const entered: number[] = [];
  scene.addEventListener('ki-end', () => {
    completed.push(caption(scene));
    scene.loop = false;
  });
  scene.addEventListener('ki-step', (event) => {
    entered.push((event as CustomEvent<{ index: number }>).detail.index);
  });
  await scene.seek(9.15);
  entered.length = 0;
  await scene.play();
  await changed(() => completed.length > 0);
  await frame();
  await frame();
  expect(completed).toEqual([input.say[4]]);
  expect(entered).toEqual([]);
  expect(marker(scene)).toBe(552);
  expect(scene.shadowRoot?.querySelector('input')?.valueAsNumber).toBe(9.2);
  expect(page.getByRole('button', { name: 'Play', exact: true }).query()).not.toBeNull();
});

it(
  'S14 fits six long RTL nodes with the caption and stable target width',
  async () => {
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
    const visited: number[] = [];
    scene.addEventListener('ki-step', () => {
      captions.push(caption(scene));
      visited.push(marker(scene));
    });
    await playThrough(scene, () => scene.play());
    expect(captions).toEqual(['واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'تم']);
    const boxes = Array.from(scene.shadowRoot?.querySelectorAll('[part^="b"] rect') ?? []);
    expect(boxes).toHaveLength(6);
    const bounds = scene.shadowRoot?.querySelector('svg')?.getBoundingClientRect();
    if (!bounds) throw new Error('Missing stage bounds');
    boxes.forEach((box, index) => {
      const painted = box.getBoundingClientRect();
      expect(painted.left).toBeGreaterThanOrEqual(bounds.left);
      expect(painted.right).toBeLessThanOrEqual(bounds.right);
      expect(painted.top).toBeGreaterThanOrEqual(bounds.top);
      expect(painted.bottom).toBeLessThanOrEqual(bounds.bottom);
      const geometry = (box as SVGRectElement).getBBox();
      expect(visited[index]).toBeCloseTo(geometry.x + geometry.width / 2, 3);
    });
    expect(caption(scene)).toBe('تم');
  },
  playbackTestTimeout,
);

it('fits and repaints label and note after typography overrides and late font loading', async () => {
  stylesheet(base);
  const parent = document.createElement('div');
  parent.style.setProperty('--ki-scene-font-body', 'Late Scene Font, serif');
  document.body.append(parent);
  const scene = await mount(input, parent);
  await scene.seek(4.5);
  const position = marker(scene);
  const text = () => [
    ...(scene.shadowRoot?.querySelectorAll<SVGTextElement>('[part="b1"] text') ?? []),
  ];
  const checkFrame = () => {
    expect(marker(scene)).toBe(position);
    expect(caption(scene)).toBe(input.say[2]);
    expect(scene.shadowRoot?.querySelector('input')?.valueAsNumber).toBe(4.5);
    expect(page.getByRole('button', { name: 'Play', exact: true }).query()).not.toBeNull();
  };
  const checkFit = () => {
    const labels = text().filter((row) => row.getAttribute('font-weight') === '700');
    const notes = text().filter((row) => row.getAttribute('font-weight') === '550');
    const box = scene.shadowRoot
      ?.querySelector<SVGRectElement>('[part="b1"] rect')
      ?.getBoundingClientRect();
    if (!box) throw new Error('Missing fitted text box');
    expect(labels.map((row) => row.textContent)).toEqual(['Build']);
    expect(notes.map((row) => row.textContent).join(' ')).toMatch(/.{2}/u);
    for (const row of [...labels, ...notes]) {
      const bounds = row.getBoundingClientRect();
      expect(bounds.left).toBeGreaterThanOrEqual(box.left - 0.01);
      expect(bounds.right).toBeLessThanOrEqual(box.right + 0.01);
      expect(bounds.top).toBeGreaterThanOrEqual(box.top - 0.01);
      expect(bounds.bottom).toBeLessThanOrEqual(box.bottom + 0.01);
    }
    const labelBottom = Math.max(...labels.map((row) => row.getBoundingClientRect().bottom));
    const noteTop = Math.min(...notes.map((row) => row.getBoundingClientRect().top));
    expect(noteTop).toBeGreaterThanOrEqual(labelBottom - 0.01);
  };
  parent.style.setProperty('--ki-scene-font-scale', '2');
  parent.style.setProperty('--ki-scene-label-size', '17');
  parent.style.setProperty('--ki-scene-detail-size', '12');
  parent.style.setProperty('--ki-scene-label-weight', '700');
  parent.style.setProperty('--ki-scene-note-weight', '550');
  await changed(() => text()[0]?.getAttribute('font-weight') === '700');
  const label = text()[0];
  if (!label) throw new Error('Missing fitted label');
  checkFit();
  checkFrame();

  const before = label.getComputedTextLength();
  const alternate = new FontFace('Late Scene Font', `url(${fontUrl})`, { weight: '100 900' });
  document.fonts.add(alternate);
  try {
    await document.fonts.load('700 34px "Late Scene Font"', 'Build');
    await document.fonts.ready;
    await changed(() => text()[0] !== label && text()[0]?.getComputedTextLength() !== before);
    checkFit();
    checkFrame();
  } finally {
    document.fonts.delete(alternate);
  }
});

it('S15 S17 freezes the offscreen transfer while a second scene keeps the clock running', async () => {
  const scene = await mount();
  const running = await mount();
  await scene.seek(4.5);
  const events: number[] = [];
  scene.addEventListener('ki-step', (event) => {
    events.push((event as CustomEvent<{ index: number }>).detail.index);
  });
  const position = marker(scene);
  await scene.play();
  expect(page.getByRole('button', { name: 'Pause', exact: true }).query()).not.toBeNull();
  scene.style.position = 'fixed';
  scene.style.insetBlockStart = '-2000px';
  expect(viewportWatch(scene).left, 'scene loop heard the scene left').toBe(true);
  const elapsed = new Promise<void>((resolve) => {
    running.addEventListener(
      'ki-step',
      () => {
        resolve();
      },
      { once: true },
    );
  });
  await running.play();
  await elapsed;
  expect(marker(scene)).toBe(position);
  expect(caption(scene)).toBe(input.say[2]);
  expect(events).toEqual([]);

  // Queue through the browser scheduler after the observer sees a positive intersection.
  // The registration order gives the player its callback before the witness rAF.
  let first: number | undefined;
  const observed = new Promise<void>((resolve) => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.intersectionRatio > 0)) return;
        observer.disconnect();
        requestAnimationFrame(() => {
          first = marker(scene);
          resolve();
        });
      },
      { threshold: 1e-7 },
    );
    observer.observe(scene);
    scene.style.insetBlockStart = '0px';
  });
  await observed;
  expect(first).toBe(position);
  await changed(() => marker(scene) > position);
  expect(marker(scene)).toBeLessThan(398);
  expect(caption(scene)).toBe(input.say[2]);
  expect(events).toEqual([]);
});

it('wakes on positive area after edge contact and continues in an adopted document', async () => {
  const iframe = document.createElement('iframe');
  iframe.style.blockSize = '240px';
  iframe.style.inlineSize = '400px';
  document.body.append(iframe);
  const destination = iframe.contentDocument;
  if (!destination) throw new Error('Missing destination document');
  const scene = await mount();
  await scene.seek(4.5);
  scene.style.inlineSize = '250px';
  scene.style.position = 'fixed';
  scene.style.insetInlineStart = '0';
  scene.style.insetBlockStart = '100vh';
  expect(viewportWatch(scene).left, 'scene loop heard the scene left').toBe(true);
  const position = marker(scene);
  await scene.play();
  await frame();
  await frame();
  expect(marker(scene)).toBe(position);
  scene.style.insetBlockStart = 'calc(100vh - 16px)';
  await changed(() => marker(scene) > position);
  await scene.seek(4.5);
  const unobserve = vi.spyOn(IntersectionObserver.prototype, 'unobserve');
  try {
    destination.adoptNode(scene);
    scene.style.insetBlockStart = '0';
    destination.body.append(scene);
    expect(unobserve).toHaveBeenCalledWith(scene);
  } finally {
    unobserve.mockRestore();
  }
  expect(caption(scene)).toBe(input.say[2]);
  await changed(() => marker(scene) > position);
  expect(marker(scene)).toBeLessThan(398);
  expect(scene.ownerDocument).toBe(destination);
});

it('S24 shows the first held frame before play and starts playback at zero', async () => {
  stylesheet(base);
  const scene = await mount();
  scene.motion = 'full';
  scene.style.setProperty('--ki-scene-tempo', '4');
  await settleFrame(scene);
  const opacity = () => scene.shadowRoot?.querySelector<SVGElement>('[part="tk"]')?.style.opacity;
  const time = () =>
    scene.shadowRoot?.querySelector<HTMLInputElement>('input[type="range"]')?.valueAsNumber;
  expect(opacity()).toBe('1');
  expect(caption(scene)).toBe(input.say[0]);
  expect(time()).toBe(0);
  await scene.play();
  expect(time()).toBe(0);
  expect(opacity()).toBe('0');
  await changed(() => (time() ?? 0) > 0);
  await scene.pause();
  expect(time()).toBeLessThan(1.5);
  expect(opacity()).toBe('0');
});

it('S23 fits a 320px stage and uses 24px compact controls and 500-weight captions', async () => {
  stylesheet(base);
  const parent = document.createElement('div');
  parent.style.inlineSize = '320px';
  parent.dataset['kiDensity'] = 'compact';
  document.body.append(parent);
  const scene = await mount(input, parent);
  const stage = scene.shadowRoot?.querySelector('.stage');
  const narration = scene.shadowRoot?.querySelector('.caption');
  if (!stage || !narration) throw new Error('Missing stage or narration');
  expect(stage.getBoundingClientRect().width).toBeLessThanOrEqual(320);
  expect(getComputedStyle(narration).fontWeight).toBe('500');
  const controls = page.getByRole('group', { name: 'Playback controls' });
  for (const control of [
    ...controls.getByRole('button').elements(),
    controls.getByRole('slider').element(),
  ]) {
    expect(control.getBoundingClientRect().height).toBe(24);
  }
});

it('S26 gives Play a visible light-page hover and keyboard press', async () => {
  stylesheet(base);
  const scene = await mount();
  scene.setAttribute('data-ki-color-scheme', 'light');
  const play = page.getByRole('button', { name: 'Play', exact: true });
  const button = play.element() as HTMLButtonElement;
  const rest = getComputedStyle(button).backgroundColor;
  await play.hover();
  await expect.poll(() => getComputedStyle(button).backgroundColor).not.toBe(rest);
  button.focus();
  await userEvent.keyboard('{Space>}');
  try {
    await expect
      .poll(() => getComputedStyle(button).transform)
      .toBe('matrix(0.98, 0, 0, 0.98, 0, 0)');
  } finally {
    await userEvent.keyboard('{/Space}');
  }
});
