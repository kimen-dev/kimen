import { afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture.
import { expectAccessible } from '../../elements/browser-tests/axe.js';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';

import { changed, holdFrame } from './fixture.js';

export interface CompareElement extends HTMLElement {
  autoplay: boolean;
  loop: boolean;
  controls: boolean;
  motion: 'auto' | 'reduced' | 'full';
  locale: string;
  spec: string;
  seek(time: number): Promise<void>;
  goToStep(index: number): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
}

export interface CompareSample {
  readonly type: string;
  readonly data: unknown;
  readonly say: readonly string[];
}

interface SceneTest {
  readonly define: () => void;
  readonly name: string;
  readonly sample: CompareSample;
  readonly times: readonly number[];
  readonly ids: {
    playback: string;
    geometry: string;
    invalid: string;
    reduced: string;
    keyboard: string;
    part: string;
  };
  readonly edges: readonly { input: CompareSample; duration: number; count: number }[];
  readonly countSelector: string;
  readonly assertGeometry: (svg: SVGSVGElement, count: number) => void;
  readonly assertReduced: (svg: SVGSVGElement, step: number) => void;
  readonly invalid: CompareSample;
  readonly messages: readonly string[];
  readonly override: {
    readonly part: string;
    readonly paint: 'fill' | 'stroke';
    readonly token: string;
    readonly first: string;
    readonly other: string;
    readonly step: number;
  };
}

export function stylesheet(css: string): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = css;
  document.body.append(style);
  return style;
}

export async function mountCompare(
  input: CompareSample,
  parent: HTMLElement = document.body,
): Promise<CompareElement> {
  const tag = `ki-scene-${input.type}`;
  const scene = document.createElement(tag) as CompareElement;
  scene.autoplay = false;
  scene.loop = false;
  scene.motion = 'full';
  scene.locale = 'en';
  scene.spec = JSON.stringify(input);
  scene.style.inlineSize = 'min(100%, 640px)';
  parent.append(scene);
  await changed(() => scene.shadowRoot?.querySelector('svg') !== null && !!scene.shadowRoot);
  return scene;
}

export function stageSvg(scene: CompareElement): SVGSVGElement {
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing comparison stage');
  return svg;
}

const caption = (scene: CompareElement) =>
  scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent;

export function drawnPart(svg: SVGSVGElement, id: string): SVGGraphicsElement {
  const part = svg.querySelector<SVGGraphicsElement>(`[part="${id}"]`);
  if (!part) throw new Error(`Missing comparison part ${id}`);
  const graphic = part.querySelector<SVGGraphicsElement>('text, rect, path') ?? part;
  expect(Number(getComputedStyle(part).opacity), id).toBeGreaterThan(0.001);
  if (graphic.localName === 'path') {
    expect(Number.parseFloat(getComputedStyle(graphic).strokeDashoffset) || 0, id).toBeLessThan(
      0.999,
    );
  }
  return graphic;
}

export function hiddenPart(svg: SVGSVGElement, id: string): void {
  const part = svg.querySelector<SVGGraphicsElement>(`[part="${id}"]`);
  if (!part) throw new Error(`Missing comparison part ${id}`);
  expect(
    Number(getComputedStyle(part).opacity) === 0 ||
      Number.parseFloat(getComputedStyle(part).strokeDashoffset) >= 0.999,
    id,
  ).toBe(true);
}

export function compareSuite(config: SceneTest): void {
  const { sample, times, name, ids, override } = config;
  beforeAll(config.define);
  afterEach(() => {
    document.body.replaceChildren();
  });

  it(`${ids.playback} plays each caption in the named, accessible comparison`, async () => {
    stylesheet(base);
    const scene = await mountCompare(sample);
    const received = [{ index: 0, line: caption(scene) }];
    scene.style.setProperty('--ki-scene-tempo', '0.25');
    scene.style.setProperty('--ki-scene-hold', '0');
    scene.addEventListener('ki-step', (event) => {
      const { index } = (event as CustomEvent<{ index: number }>).detail;
      received.push({ index, line: caption(scene) });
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
    await expect.element(page.getByRole('img', { name })).toBeVisible();
    await scene.play();
    await done;
    expect(received).toEqual(sample.say.map((line, index) => ({ index, line })));
  }, 8000);

  it.each(config.edges)(
    `${ids.geometry} fits $count in the final held frame`,
    async ({ input, duration, count }) => {
      stylesheet(base);
      const scene = await mountCompare(input);
      await scene.seek(duration);
      const svg = stageSvg(scene);
      expect(svg.querySelectorAll(config.countSelector)).toHaveLength(count);
      config.assertGeometry(svg, count);
      const stage = svg.getBoundingClientRect();
      for (const graphic of svg.querySelectorAll('text, rect, circle')) {
        const box = graphic.getBoundingClientRect();
        expect(box.left, graphic.textContent).toBeGreaterThanOrEqual(stage.left - 0.1);
        expect(box.right, graphic.textContent).toBeLessThanOrEqual(stage.right + 0.1);
        expect(box.top, graphic.textContent).toBeGreaterThanOrEqual(stage.top - 0.1);
        expect(box.bottom, graphic.textContent).toBeLessThanOrEqual(stage.bottom + 0.1);
      }
    },
  );

  it(`${ids.invalid} removes the stage and reports every error in malformed comparison data`, async () => {
    const scene = await mountCompare(sample);
    await scene.play();
    scene.spec = JSON.stringify(config.invalid);
    await expect.element(page.getByRole('alert')).toBeVisible();
    expect(scene.shadowRoot?.querySelector('[part="stage"], [part="controls"]')).toBeNull();
    expect(
      [...(scene.shadowRoot?.querySelectorAll('[role="alert"] li') ?? [])].map(
        (line) => line.textContent,
      ),
    ).toEqual(config.messages);
  });

  it(`${ids.reduced} draws every full-motion end frame as soon as its reduced-motion cue starts`, async () => {
    stylesheet(base);
    const scene = await mountCompare(sample);
    for (const [index, time] of times.entries()) {
      scene.motion = 'full';
      await scene.seek(time);
      const full = scenePaintRecords(stageSvg(scene));
      scene.motion = 'reduced';
      await scene.goToStep(index);
      expect(caption(scene)).toBe(sample.say[index]);
      config.assertReduced(stageSvg(scene), index);
      expect(scenePaintRecords(stageSvg(scene))).toEqual(full);
      await scene.pause();
    }
  });

  it(`${ids.keyboard} advances by Space and retains visible focus`, async () => {
    stylesheet(base);
    const scope = document.createElement('main');
    scope.style.backgroundColor = 'var(--ki-surface-base)';
    document.body.append(scope);
    const scene = await mountCompare(sample, scope);
    const next = page.getByRole('button', { name: 'Next step', exact: true }).element();

    next.focus();
    await userEvent.keyboard(' ');
    await changed(() => caption(scene) === sample.say[1]);
    expect(scene.shadowRoot?.activeElement).toBe(next);
    expect(getComputedStyle(next).outlineStyle).toBe('solid');
    await expect.element(page.getByRole('img', { name, exact: true })).toBeVisible();
    const heldTime = times[1] ?? 0;
    await holdFrame(scene, heldTime);
    const timeline = page
      .getByRole('slider', { name: 'Timeline', exact: true })
      .element() as HTMLInputElement;
    await expect.element(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    await expectAccessible(scope);
    expect(timeline.valueAsNumber).toBeCloseTo(heldTime, 3);
    expect(caption(scene)).toBe(sample.say[1]);
  });

  it(`${ids.part} repaints one part without changing its neighbor`, async () => {
    const styles = stylesheet(base);
    const scene = await mountCompare(sample);
    await scene.seek(times[override.step] ?? 0);
    const svg = stageSvg(scene);
    const first = svg.querySelector(override.first);
    const other = svg.querySelector(override.other);
    if (!first || !other) throw new Error('Missing part override witnesses');
    const before = getComputedStyle(first)[override.paint];
    const unaffected = getComputedStyle(other)[override.paint];
    styles.textContent += `\nki-scene-${sample.type}::part(${override.part}) { ${override.token}: rgb(20, 40, 60); }`;
    expect(getComputedStyle(first)[override.paint]).not.toBe(before);
    expect(getComputedStyle(first)[override.paint]).toBe('rgb(20, 40, 60)');
    expect(getComputedStyle(other)[override.paint]).toBe(unaffected);
  });
}
