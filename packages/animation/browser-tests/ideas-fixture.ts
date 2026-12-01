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

interface Tests<Data> {
  readonly descriptor: SceneDescriptor;
  readonly define: () => void;
  readonly input: IdeaSpec & { data: Data };
  readonly variants: readonly Data[];
  readonly invalid: unknown;
  readonly ids: readonly string[];
  readonly beats: (data: Data) => readonly (readonly string[])[];
  readonly rangeLanguage?: { dir: string; lang: string };
  readonly checkRange?: (svg: SVGSVGElement, data: Data, index: number) => void;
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
  language?: { dir: string; lang: string },
): Promise<IdeaElement> {
  const scene = document.createElement(`ki-scene-${spec.type}`) as IdeaElement;
  scene.style.inlineSize = '640px';
  Object.assign(scene, { motion, spec: JSON.stringify(spec), autoplay: false, loop: false });
  Object.assign(scene, language);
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

function paintedParts(svg: SVGSVGElement): SVGGraphicsElement[] {
  return [...svg.querySelectorAll<SVGGraphicsElement>('text, rect, path, circle')].filter(
    (node) => {
      if (node.closest('defs, marker') || visibleOpacity(node, svg) <= 0.001) return false;
      const paint = getComputedStyle(node);
      if (paint.fill === 'none' && paint.stroke === 'none') return false;
      if (node.localName === 'path' && Number.parseFloat(paint.strokeDashoffset) >= 1) return false;
      const { width, height } = node.getBBox();
      return node.localName === 'path' ? width > 0 || height > 0 : width > 0 && height > 0;
    },
  );
}

function checkBeat(
  scene: IdeaElement,
  beat: number,
  expected: readonly string[],
): SVGGraphicsElement[] {
  const svg = stageSvg(scene);
  const parts = paintedParts(svg);
  const partId = (node: Element) => node.closest('[part]')?.getAttribute('part') ?? node.localName;
  expect([...new Set(parts.map(partId))].sort()).toEqual([...expected].sort());
  for (const part of parts) {
    const id = partId(part);
    const alpha = visibleOpacity(part, svg);
    const canDim =
      (scene.localName === 'ki-scene-myth-fact' && beat > 0 && /^m[12]$/u.test(id)) ||
      (scene.localName === 'ki-scene-ladder' && beat === 2 && id !== 'v14');
    if (canDim) expect(alpha, id).toBeGreaterThanOrEqual(0.28);
    else expect(alpha, id).toBe(1);
    if (id === 'bar') expect(part.getBBox().width).toBeCloseTo(200);
    if (part.localName === 'path')
      expect(Number.parseFloat(getComputedStyle(part).strokeDashoffset), id).toBeCloseTo(0);
    for (const span of part.querySelectorAll('tspan'))
      expect(visibleOpacity(span, svg), span.textContent).toBeCloseTo(visibleOpacity(part, svg));
    const owner = part.closest('[clip-path]');
    const clipId = /#([^)]*)/u.exec(owner?.getAttribute('clip-path') ?? '')?.[1];
    if (clipId) {
      const clip = svg.querySelector<SVGRectElement>(`[id="${clipId}"] rect`);
      if (!clip) throw new Error(`Missing clip for ${id}`);
      const box = part.getBBox();
      // S28 requires the complete fact at the held cue. Firefox reports an
      // empty layout box for the clip in <defs>, so read its SVG lengths.
      const bounds = {
        x: clip.x.animVal.value,
        y: clip.y.animVal.value,
        width: clip.width.animVal.value,
        height: clip.height.animVal.value,
      };
      expect(bounds.x, id).toBeLessThanOrEqual(box.x);
      expect(bounds.y, id).toBeLessThanOrEqual(box.y);
      expect(bounds.x + bounds.width + 0.1, id).toBeGreaterThanOrEqual(box.x + box.width);
      expect(bounds.y + bounds.height + 0.1, id).toBeGreaterThanOrEqual(box.y + box.height);
    }
  }
  return parts;
}

export function runIdeaTests<Data>(options: Tests<Data>): void {
  const {
    descriptor,
    define,
    input,
    variants,
    invalid,
    ids,
    beats,
    rangeLanguage,
    checkRange,
    themePart,
    themeTarget,
  } = options;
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
    const schedule = sceneSchedule(descriptor, input.data);
    const expected = beats(input.data);
    expect(expected).toHaveLength(schedule.steps.length);
    checkBeat(scene, expected.length - 1, expected.at(-1) ?? []);
    for (const [index, parts] of expected.entries()) {
      // Inspect a settled frame on the full-motion timeline without racing a real RAF.
      const following = schedule.steps[index + 1]?.[0];
      await scene.seek(following === undefined ? schedule.duration : following - 0.001);
      expect(caption(scene)).toBe(input.say[index]);
      checkBeat(scene, index, parts);
    }
  });

  it(`${ids[1] ?? ''} keeps every supported count inside the stage`, async () => {
    stylesheet(base);
    for (const data of variants) {
      const schedule = sceneSchedule(descriptor, data);
      const scene = await mountIdea(
        { ...input, data, say: schedule.steps.map(([, say]) => say) },
        'reduced',
        document.body,
        rangeLanguage,
      );
      const svg = stageSvg(scene);
      if (rangeLanguage) {
        expect(getComputedStyle(scene).direction).toBe(rangeLanguage.dir);
        expect(scene.lang).toBe(rangeLanguage.lang);
      }
      const expected = beats(data);
      expect(expected).toHaveLength(schedule.steps.length);
      for (const [index, ids] of expected.entries()) {
        await scene.goToStep(index);
        const parts = checkBeat(scene, index, ids);
        checkRange?.(svg, data, index);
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
    const expected = beats(input.data);
    expect(expected).toHaveLength(input.say.length);
    for (const [index, parts] of expected.entries()) {
      await scene.goToStep(index);
      expect(caption(scene)).toBe(input.say[index]);
      checkBeat(scene, index, parts);
    }
    await scene.goToStep(0);
    checkBeat(scene, 0, expected[0] ?? []);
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
