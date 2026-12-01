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

interface SceneCase {
  readonly define: () => void;
  readonly descriptor: SceneDescriptor;
  readonly example: SceneInput;
  readonly boundaries: readonly unknown[];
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

function stage(scene: SceneElement): SVGSVGElement {
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing stage');
  return svg;
}

function part(scene: SceneElement, name: string): SVGElement {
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

export function runCodeAiSceneTests(config: SceneCase): void {
  const { define, descriptor, example, boundaries, invalid, errors, landmarks, theme, titles } =
    config;
  beforeAll(define);
  afterEach(() => {
    document.body.replaceChildren();
  });

  it(titles[0], async () => {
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
    expect(paintOpacity(part(scene, landmarks.at(-1) ?? ''), stage(scene))).toBeCloseTo(1);
  });

  it(titles[1], async () => {
    install(base);
    for (const data of boundaries) {
      const say = sceneSchedule(descriptor, data).steps.map(([, line]) => line);
      const scene = await mountCodeAi({ ...example, data, say });
      scene.motion = 'full';
      try {
        for (const time of heldTimes(descriptor, data)) {
          await scene.seek(time);
          const svg = stage(scene);
          const bounds = svg.getBoundingClientRect();
          let count = 0;
          for (const shape of svg.querySelectorAll('rect, text, circle')) {
            if (paintOpacity(shape, svg) < 0.98 || shape.closest('defs, marker')) continue;
            const rect = shape.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            expect(rect.left).toBeGreaterThanOrEqual(bounds.left - 0.1);
            expect(rect.right).toBeLessThanOrEqual(bounds.right + 0.1);
            expect(rect.top).toBeGreaterThanOrEqual(bounds.top - 0.1);
            expect(rect.bottom).toBeLessThanOrEqual(bounds.bottom + 0.1);
            count += 1;
          }
          expect(count).toBeGreaterThan(0);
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
    const scene = await mountCodeAi(example);
    scene.motion = 'reduced';
    await expect.element(page.getByRole('img', { name: descriptor.name })).toBeVisible();
    const { steps } = sceneSchedule(descriptor, example.data);
    for (const [index, [time]] of steps.entries()) {
      await scene.seek(time + 0.002);
      expect(paintOpacity(part(scene, landmarks[index] ?? ''), stage(scene))).toBeCloseTo(1);
      expect(
        scene.shadowRoot?.querySelector('[part="caption"][aria-live="polite"]')?.textContent,
      ).toBe(example.say[index]);
    }
    await expectAccessible(scene);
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
