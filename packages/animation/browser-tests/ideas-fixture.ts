import { afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import type { SceneDescriptor } from '../src/contracts/scene-definition.js';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { caption, changed } from './fixture.js';

export interface IdeaSpec {
  type: string;
  data: unknown;
  say: readonly string[];
}

interface IdeaElement extends HTMLElement {
  spec: string;
  autoplay: boolean;
  loop: boolean;
  motion: 'full' | 'reduced';
  seek(time: number): Promise<void>;
  goToStep(index: number): Promise<void>;
  play(): Promise<void>;
}

interface Tests {
  readonly descriptor: SceneDescriptor;
  readonly define: () => void;
  readonly input: IdeaSpec;
  readonly variants: readonly unknown[];
  readonly invalid: unknown;
  readonly ids: readonly string[];
  readonly cues: readonly string[];
  readonly themePart: string;
  readonly themeTarget: 'text' | 'rect';
}

export function stylesheet(css: string): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = css;
  document.body.append(style);
  return style;
}

export async function mountIdea(
  spec: IdeaSpec,
  motion: IdeaElement['motion'] = 'reduced',
  parent: HTMLElement = document.body,
): Promise<IdeaElement> {
  const scene = document.createElement(`ki-scene-${spec.type}`) as IdeaElement;
  scene.style.inlineSize = '640px';
  Object.assign(scene, { motion, spec: JSON.stringify(spec), autoplay: false, loop: false });
  parent.append(scene);
  await changed(() => caption(scene) === spec.say[0]);
  return scene;
}

export function stageSvg(scene: HTMLElement): SVGSVGElement {
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing stage');
  return svg;
}

export function visibleOpacity(el: Element, stage: SVGSVGElement): number {
  let opacity = 1;
  for (let parent: Element | null = el; parent && parent !== stage; parent = parent.parentElement) {
    const css = getComputedStyle(parent);
    if (css.display === 'none' || css.visibility === 'hidden') return 0;
    opacity *= Number(css.opacity);
    const clip = /#([^"')]+)/u.exec(css.clipPath)?.[1];
    if (clip && stage.querySelector(`[id="${clip}"] rect[width="0"]`)) return 0;
  }
  return opacity;
}

function checkBeat(scene: IdeaElement, id: string): void {
  const svg = stageSvg(scene);
  const witness = svg.querySelector(`[part="${id}"]`);
  if (!witness) throw new Error(`Missing part ${id}`);
  const paint = getComputedStyle(witness);
  expect(visibleOpacity(witness, svg), id).toBeGreaterThan(0);
  if (witness.localName === 'path') expect(parseFloat(paint.strokeDashoffset)).toBeCloseTo(0);
}

export function runIdeaTests(options: Tests): void {
  const { descriptor, define, input, variants, invalid, ids, cues, themePart, themeTarget } =
    options;
  beforeAll(define);
  afterEach(() => {
    document.body.replaceChildren();
  });

  it(`${ids[0] ?? ''} plays the authored sequence with the supplied captions`, async () => {
    stylesheet(base);
    const scene = await mountIdea(input, 'full');
    scene.style.setProperty('--ki-scene-tempo', '0.25');
    scene.style.setProperty('--ki-scene-hold', '0');
    const visited = [caption(scene)];
    scene.addEventListener('ki-step', () => visited.push(caption(scene)));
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
    expect(visited).toEqual(input.say);
    checkBeat(scene, cues.at(-1) ?? '');
  });

  it(`${ids[1] ?? ''} keeps the small, authored, and large variants inside the stage`, async () => {
    stylesheet(base);
    for (const data of variants) {
      const schedule = sceneSchedule(descriptor, data);
      const scene = await mountIdea({ ...input, data, say: schedule.steps.map(([, say]) => say) });
      const svg = stageSvg(scene);
      for (const [index] of schedule.steps.entries()) {
        await scene.goToStep(index);
        const parts = [
          ...svg.querySelectorAll<SVGGraphicsElement>('text, rect, path, circle'),
        ].filter((node) => !node.closest('defs, marker') && visibleOpacity(node, svg) > 0.001);
        expect(parts.some((node) => node.localName === 'text')).toBe(true);
        const toStage = svg.getCTM()?.inverse();
        if (!toStage) throw new Error('Missing stage transform');
        for (const part of parts) {
          const label = part.closest('[part]')?.getAttribute('part') ?? part.localName;
          const { x, y, width, height } = part.getBBox();
          const matrix = part.getCTM();
          if (!matrix) throw new Error('Missing part transform');
          if (part.localName === 'text') expect(width, label).toBeGreaterThan(0);
          const transform = toStage.multiply(matrix);
          const corners = [
            new DOMPoint(x, y),
            new DOMPoint(x + width, y),
            new DOMPoint(x, y + height),
            new DOMPoint(x + width, y + height),
          ].map((point) => point.matrixTransform(transform));
          for (const point of corners) {
            expect(point.x, label).toBeGreaterThanOrEqual(-1);
            expect(point.x, label).toBeLessThanOrEqual(641);
            expect(point.y, label).toBeGreaterThanOrEqual(-1);
            expect(point.y, label).toBeLessThanOrEqual(361);
          }
        }
      }
      scene.remove();
    }
  });

  it(`${ids[2] ?? ''} clears the stage and reports every independent issue`, async () => {
    stylesheet(base);
    const scene = await mountIdea(input);
    const broken = { ...input, data: invalid, say: ['Only one cue'] };
    const { issues } = validateScene(descriptor, broken);
    expect(issues.length).toBeGreaterThanOrEqual(3);
    scene.spec = JSON.stringify(broken);
    await changed(() => scene.shadowRoot?.querySelector('[role="alert"]') != null);
    expect(scene.shadowRoot?.querySelectorAll('[role="alert"] li')).toHaveLength(issues.length);
    expect(scene.shadowRoot?.querySelector('[part="stage"], [part="caption"]')).toBeNull();
  });

  it(`${ids[3] ?? ''} immediately shows the end of every reduced-motion beat`, async () => {
    stylesheet(base);
    const scene = await mountIdea(input);
    for (const [index, id] of cues.entries()) {
      await scene.goToStep(index);
      expect(caption(scene)).toBe(input.say[index]);
      checkBeat(scene, id);
    }
    await scene.goToStep(0);
    checkBeat(scene, cues[0] ?? '');
  });

  it(`${ids[4] ?? ''} accepts Space and announces the cue on the named stage`, async () => {
    stylesheet(base);
    const scene = await mountIdea(input);
    const next = [...(scene.shadowRoot?.querySelectorAll('button') ?? [])].find(
      (button) => button.textContent === 'Next step',
    );
    if (!next) throw new Error('Missing next-step button');
    next.focus();
    await userEvent.keyboard(' ');
    await expect.element(page.getByRole('img', { name: descriptor.name })).toBeVisible();
    expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(input.say[1]);
    expect(scene.shadowRoot?.activeElement).toBe(next);
    expect(getComputedStyle(next).outlineStyle).toBe('solid');
    expect(next.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
  });

  it(`${ids[5] ?? ''} applies the theme override to the chosen part`, async () => {
    const style = stylesheet(base);
    const scene = await mountIdea(input);
    const svg = stageSvg(scene);
    const target = svg.querySelector(`[part="${themePart}"] ${themeTarget}`);
    if (!target) throw new Error('Missing theming witness');
    const original = getComputedStyle(target).fill;
    const token = themeTarget === 'rect' ? 'node' : themePart === 'rt0' ? 'ink-muted' : 'ink';
    style.textContent += `ki-scene-${input.type}::part(${themePart}) { --ki-scene-${token}: rgb(20, 40, 60); }`;
    expect(original).not.toBe('rgb(20, 40, 60)');
    expect(getComputedStyle(target).fill).toBe('rgb(20, 40, 60)');
  });
}
