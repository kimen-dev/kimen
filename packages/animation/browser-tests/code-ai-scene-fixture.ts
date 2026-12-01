import { afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import { expectAccessible } from '../../elements/browser-tests/axe.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';

import { sceneSchedule, type SceneDescriptor } from '../src/contracts/scene-definition.js';
import { caption, changed } from './fixture.js';

export interface SceneInput {
  readonly type: string;
  readonly data: unknown;
  readonly say: readonly string[];
}

interface SceneElement extends HTMLElement {
  motion: 'auto' | 'full' | 'reduced';
  spec: string;
  play(): Promise<void>;
  pause(): Promise<void>;
  seek(seconds: number): Promise<void>;
}

interface SceneCase<Data> {
  readonly define: () => void;
  readonly descriptor: SceneDescriptor;
  readonly example: SceneInput & { readonly data: Data };
  readonly boundaries: readonly Data[];
  readonly checkFrame: (frame: SceneFrame, data: Data, step: number) => void;
  readonly invalid: unknown;
  readonly errors: readonly string[];
  readonly landmarks: readonly string[];
  readonly theme: readonly [target: string, witness: string, token: string];
  readonly titles: readonly [
    play: string,
    layout: string,
    validation: string,
    reduced: string,
    keyboard: string,
    theme: string,
  ];
}

export async function mountCodeAi(
  input: SceneInput,
  parent: HTMLElement = document.body,
): Promise<SceneElement> {
  const scene = document.createElement(`ki-scene-${input.type}`) as SceneElement;
  scene.setAttribute('autoplay', 'false');
  scene.setAttribute('loop', 'false');
  scene.style.inlineSize = '640px';
  scene.style.maxInlineSize = '100%';
  scene.spec = JSON.stringify(input);
  parent.append(scene);
  await changed(() => Boolean(scene.shadowRoot?.querySelector('[part="stage"]')));
  return scene;
}

export function stage(scene: SceneElement): SVGSVGElement {
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing stage');
  return svg;
}

export function part(scene: SceneElement, name: string): SVGElement {
  const node = stage(scene).querySelector<SVGElement>(`[part="${name}"]`);
  if (!node) throw new Error(`Missing part ${name}`);
  return node;
}

export function paintOpacity(node: Element, boundary: Element): number {
  let opacity = 1;
  for (
    let current: Element | null = node;
    current && current !== boundary;
    current = current.parentElement
  ) {
    opacity *= Number(getComputedStyle(current).opacity);
  }
  return opacity;
}

export function inside(inner: DOMRect, outer: DOMRect): void {
  expect(inner.left).toBeGreaterThanOrEqual(outer.left - 0.1);
  expect(inner.right).toBeLessThanOrEqual(outer.right + 0.1);
  expect(inner.top).toBeGreaterThanOrEqual(outer.top - 0.1);
  expect(inner.bottom).toBeLessThanOrEqual(outer.bottom + 0.1);
}

export function separates(rows: readonly DOMRect[]): void {
  for (const [index, a] of rows.entries()) {
    for (const b of rows.slice(index + 1)) {
      expect(
        Math.min(a.right, b.right) - Math.max(a.left, b.left) <= 0.5 ||
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) <= 0.5,
      ).toBe(true);
    }
  }
}

class SceneFrame {
  constructor(readonly scene: SceneElement) {}

  shown(id: string): SVGElement {
    const node = part(this.scene, id);
    expect(paintOpacity(node, stage(this.scene)), id).toBeCloseTo(1);
    return node;
  }

  hidden(id: string): void {
    expect(paintOpacity(part(this.scene, id), stage(this.scene)), id).toBe(0);
  }

  box(id: string): DOMRect {
    const node = this.shown(id);
    return (node.querySelector('rect') ?? node).getBoundingClientRect();
  }

  text(id: string, expected?: string): DOMRect {
    const node = this.shown(id);
    const rows = [...node.querySelectorAll('text')];
    expect(rows.length, id).toBeGreaterThan(0);
    const visible = rows.map((row) => row.textContent).join(' ');
    expect(visible.trim(), id).not.toBe('');
    if (expected !== undefined) expect(visible, id).toBe(expected);
    const bounds = node.getBoundingClientRect();
    const [first, ...rest] = rows.map((row) => row.getBoundingClientRect());
    if (!first) return bounds;
    const left = Math.min(first.left, ...rest.map((row) => row.left));
    const top = Math.min(first.top, ...rest.map((row) => row.top));
    const right = Math.max(first.right, ...rest.map((row) => row.right));
    const bottom = Math.max(first.bottom, ...rest.map((row) => row.bottom));
    return new DOMRect(left, top, right - left, bottom - top);
  }
}

function heldTimes(descriptor: SceneDescriptor, data: unknown): readonly number[] {
  const { duration, steps } = sceneSchedule(descriptor, data);
  return steps.map((_, index) => {
    const next = steps[index + 1];
    return next === undefined ? duration : next[0] - 0.001;
  });
}

function install(css: string): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = css;
  document.body.append(style);
  return style;
}

export function runCodeAiSceneTests<Data>(config: SceneCase<Data>): void {
  const {
    define,
    descriptor,
    example,
    boundaries,
    invalid,
    errors,
    landmarks,
    theme,
    titles,
    checkFrame,
  } = config;
  beforeAll(define);
  afterEach(() => {
    document.body.replaceChildren();
  });

  it(titles[0], async () => {
    install(base);
    const scene = await mountCodeAi(example);
    scene.style.setProperty('--ki-scene-tempo', '0.25');
    scene.style.setProperty('--ki-scene-hold', '0');
    scene.motion = 'full';
    const narration = [caption(scene)];
    scene.addEventListener('ki-step', (event) => {
      const { say } = (event as CustomEvent<{ say: string }>).detail;
      expect(caption(scene)).toBe(say);
      narration.push(say);
    });
    let ended = false;
    scene.addEventListener(
      'ki-end',
      () => {
        ended = true;
      },
      { once: true },
    );
    await scene.play();
    await changed(() => ended, 5000);
    expect(narration).toEqual(example.say);
    for (const [step, time] of heldTimes(descriptor, example.data).entries()) {
      await scene.seek(time);
      checkFrame(new SceneFrame(scene), example.data, step);
    }
  });

  it(titles[1], async () => {
    install(base);
    for (const data of boundaries) {
      const say = sceneSchedule(descriptor, data).steps.map(([, line]) => line);
      const scene = await mountCodeAi({ ...example, data, say });
      scene.motion = 'full';
      try {
        for (const [step, time] of heldTimes(descriptor, data).entries()) {
          await scene.seek(time);
          const svg = stage(scene);
          const bounds = svg.getBoundingClientRect();
          checkFrame(new SceneFrame(scene), data, step);
          for (const shape of svg.querySelectorAll('rect, text, circle')) {
            if (paintOpacity(shape, svg) < 0.98 || shape.closest('defs, marker')) continue;
            const rect = shape.getBoundingClientRect();
            if (rect.width && rect.height) inside(rect, bounds);
          }
        }
      } finally {
        scene.remove();
      }
    }
  });

  it(titles[2], async () => {
    const scene = await mountCodeAi(example);
    scene.spec = JSON.stringify({ ...example, data: invalid, say: [] });
    const diagnostic = () =>
      [...(scene.shadowRoot?.querySelectorAll('[role="alert"] li') ?? [])].map(
        (item) => item.textContent,
      );
    await changed(() => diagnostic().length > 0);
    expect(diagnostic()).toEqual([
      ...errors,
      `say needs ${String(example.say.length)} lines, one per step (got 0)`,
    ]);
    expect(
      scene.shadowRoot?.querySelector('[part="stage"], [part="controls"], [part="caption"]'),
    ).toBeNull();
    scene.spec = JSON.stringify(example);
    await changed(() => caption(scene) === example.say[0]);
  });

  it(titles[3], async () => {
    install(base);
    const main = document.createElement('main');
    document.body.append(main);
    const scene = await mountCodeAi(example, main);
    scene.motion = 'reduced';
    await expect.element(page.getByRole('img', { name: descriptor.name })).toBeVisible();
    const { steps } = sceneSchedule(descriptor, example.data);
    for (const [index, [time]] of steps.entries()) {
      await scene.seek(time + 0.002);
      expect(paintOpacity(part(scene, landmarks[index] ?? ''), stage(scene))).toBeCloseTo(1);
      checkFrame(new SceneFrame(scene), example.data, index);
      expect(
        scene.shadowRoot?.querySelector('[part="caption"][aria-live="polite"]')?.textContent,
      ).toBe(example.say[index]);
    }
    // A native landmark keeps the scene in axe's composed-tree context.
    await expectAccessible(main);
  });

  it(titles[4], async () => {
    install(base);
    const scene = await mountCodeAi(example);
    const timeline = scene.shadowRoot?.querySelector('input');
    const next = Array.from(scene.shadowRoot?.querySelectorAll('button') ?? []).find(
      (button) => button.textContent === 'Next step',
    );
    if (!timeline || !next) throw new Error('Missing playback controls');
    timeline.focus();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(scene.shadowRoot?.activeElement).toBe(next);
    await userEvent.keyboard(' ');
    await changed(() => caption(scene) === example.say[1]);
    expect(scene.shadowRoot?.activeElement).toBe(next);
    expect(getComputedStyle(next).outlineStyle).toBe('solid');
    expect(scene.shadowRoot?.querySelector('[aria-current="step"]')?.textContent).toBe('Step 2');
    await scene.pause();
  });

  it(titles[5], async () => {
    const style = install(base + material3);
    const scene = await mountCodeAi(example);
    const time = heldTimes(descriptor, example.data)[descriptor.id === 'token-stream' ? 1 : 0] ?? 0;
    await scene.seek(time);
    const [target, witness, token] = theme;
    const fill = (id: string) => {
      const node = part(scene, id);
      return getComputedStyle(node.querySelector('rect') ?? node).fill;
    };
    const previous = fill(witness);
    style.textContent += `ki-scene-${descriptor.id}::part(${target}) { --ki-scene-${token}: rgb(20, 40, 60); }`;
    expect(fill(target)).toBe('rgb(20, 40, 60)');
    expect(fill(witness)).toBe(previous);
  });
}
