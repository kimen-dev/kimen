import { afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only accessibility harness.
import { expectAccessible } from '../../elements/browser-tests/axe.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token assets.
import tokens from '../../tokens/dist/css/tokens.css?raw';
import { caption, changed } from './fixture.js';
import { drawFraction, pathCommands, type PaintRecord } from './reference-paint.js';

export type ThingsTag = `ki-scene-${'anatomy' | 'stack' | 'cutaway' | 'lens' | 'map'}`;
export interface ThingsInput {
  type: string;
  data: object;
  say: readonly string[];
}
export type ThingsElement = HTMLElement & {
  spec: string;
  autoplay: boolean;
  loop: boolean;
  locale: string;
  motion: 'auto' | 'full' | 'reduced';
  pause(): Promise<void>;
  play(): Promise<void>;
  seek(seconds: number): Promise<void>;
  goToStep(index: number): Promise<void>;
};

export function sceneStage(scene: HTMLElement): SVGSVGElement {
  const stage = scene.shadowRoot?.querySelector('svg');
  if (!stage) throw new Error('Missing scene stage');
  return stage;
}

export async function mountThings(
  tag: ThingsTag,
  input: ThingsInput,
  parent: HTMLElement = document.body,
  motion: ThingsElement['motion'] = 'full',
): Promise<ThingsElement> {
  const scene = document.createElement(tag) as ThingsElement;
  Object.assign(scene, {
    spec: JSON.stringify(input),
    autoplay: false,
    loop: false,
    locale: 'en',
    motion,
  });
  scene.style.inlineSize = '640px';
  parent.append(scene);
  await changed(() => caption(scene) === input.say[0]);
  return scene;
}

interface ReferenceMark {
  part: string;
  selector?: string;
  kind: string;
  keys: readonly string[];
  path?: boolean;
  draw?: boolean;
  paint?: readonly string[];
  /** A centered shape written in another coordinate system by the Stage. */
  worldCenter?: boolean;
  /** A documented difference in visibility compared with the reference. */
  skipVisibility?: boolean;
}

function markAt(records: readonly PaintRecord[], part: string, kind: string): PaintRecord {
  const mark = records.find((entry) => entry.part === part && entry.kind === kind);
  if (!mark) throw new Error(`Missing reference mark ${part} (${kind})`);
  return mark;
}

function center(mark: PaintRecord): readonly [number, number] {
  const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = mark.transform;
  const x = Number(mark.geometry['cx'] ?? 0);
  const y = Number(mark.geometry['cy'] ?? 0);
  return [a * x + c * y + e, b * x + d * y + f];
}

export function bounds(svg: SVGSVGElement, mark: SVGGraphicsElement): DOMRectReadOnly {
  const inverse = svg.getCTM()?.inverse();
  const matrix = mark.getCTM();
  if (!inverse || !matrix) throw new Error('Missing stage or mark transform');
  const { x, y, width, height } = mark.getBBox();
  const transform = inverse.multiply(matrix);
  const a = new DOMPoint(x, y).matrixTransform(transform);
  const b = new DOMPoint(x + width, y + height).matrixTransform(transform);
  return new DOMRectReadOnly(a.x, a.y, b.x - a.x, b.y - a.y);
}

export function expectInside(svg: SVGSVGElement, selector: string, panelSelector: string): void {
  const text = svg.querySelector<SVGTextElement>(selector);
  const panel = svg.querySelector<SVGGraphicsElement>(panelSelector);
  if (!text || !panel || !text.textContent)
    throw new Error(`Missing visible text or panel for ${selector}`);
  expect(text.closest('[style*="opacity: 0;"]'), selector).toBeNull();
  const area = bounds(svg, text);
  const panelArea = bounds(svg, panel);
  expect(area.width, selector).toBeGreaterThan(0);
  expect(area.height, selector).toBeGreaterThan(0);
  expect(area.left, selector).toBeGreaterThanOrEqual(panelArea.left);
  expect(area.top, selector).toBeGreaterThanOrEqual(panelArea.top);
  expect(area.right, selector).toBeLessThanOrEqual(panelArea.right);
  expect(area.bottom, selector).toBeLessThanOrEqual(panelArea.bottom);
}

function styles(css: string): void {
  const sheet = document.createElement('style');
  sheet.textContent = css;
  document.body.append(sheet);
}

interface TestSuite {
  tag: ThingsTag;
  name: string;
  define: () => void;
  input: ThingsInput;
  profile: { times: number[] };
  captured: Record<string, unknown>;
  inlineDemo?: boolean;
  identifiers: readonly [string, string, string, string, string, string];
  invalid: object;
  diagnostics: readonly string[];
  limits: readonly {
    input: ThingsInput;
    time: number;
    selector: string;
    count: number;
    fontScale?: number;
    inspect?: (scene: ThingsElement, svg: SVGSVGElement) => void | Promise<void>;
  }[];
  override: { step: number; part: string; other: string; token: string; target: string };
  reference: readonly ReferenceMark[];
}

export function runThingsTests(suite: TestSuite): void {
  const { tag, name, input, profile, identifiers } = suite;
  const [play, geometry, invalid, reduced, keyboard, theme] = identifiers;
  beforeAll(suite.define);
  afterEach(() => {
    document.body.replaceChildren();
  });

  it(`${play} plays all authored captions in order`, async () => {
    styles(tokens);
    const scene = await mountThings(tag, input);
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
    expect(sceneStage(scene).getAnimations({ subtree: true })).toEqual([]);
  }, 8000);

  if (suite.inlineDemo) {
    it(`${play} paints the named stage from an inline JSON demo`, async () => {
      const demo = document.createElement('section');
      const json = JSON.stringify(input).replace(/</gu, '\\u003c');
      demo.innerHTML = `<${tag} autoplay="false" motion="reduced"><script type="application/json">${json}</script></${tag}>`;
      document.body.append(demo);
      await expect.element(page.getByRole('img', { name })).toBeVisible();
      const scene = demo.querySelector(tag);
      if (!scene) throw new Error('Missing inline scene');
      expect(caption(scene)).toBe(input.say[0]);
    });
  }

  it.each(suite.limits)(
    `${geometry} fits all marks and text at the supported limits`,
    async ({ input, time, selector, count, fontScale, inspect }) => {
      styles(tokens);
      const parent = document.createElement('section');
      if (fontScale) parent.style.setProperty('--ki-scene-font-scale', String(fontScale));
      document.body.append(parent);
      const scene = await mountThings(tag, input, parent);
      await scene.seek(time);
      const svg = sceneStage(scene);
      expect(svg.querySelectorAll(selector)).toHaveLength(count);
      for (const text of svg.querySelectorAll('text')) {
        if (text.closest('[style*="opacity: 0;"]')) continue;
        const { left, top, right, bottom } = bounds(svg, text);
        expect(left, text.textContent).toBeGreaterThanOrEqual(0);
        expect(top, text.textContent).toBeGreaterThanOrEqual(0);
        expect(right, text.textContent).toBeLessThanOrEqual(640);
        expect(bottom, text.textContent).toBeLessThanOrEqual(360);
      }
      await inspect?.(scene, svg);
    },
  );

  it(`${invalid} shows all errors and removes the invalid stage`, async () => {
    const scene = await mountThings(tag, input);
    scene.spec = JSON.stringify({ type: input.type, data: suite.invalid, say: ['Only one.'] });
    await changed(() => scene.shadowRoot?.querySelector('[role="alert"]') != null);
    expect(
      Array.from(
        scene.shadowRoot?.querySelectorAll('[role="alert"] li') ?? [],
        (li) => li.textContent,
      ),
    ).toEqual(suite.diagnostics);
    expect(
      scene.shadowRoot?.querySelector('[part="stage"], [part="caption"], [part="controls"]'),
    ).toBeNull();
  });

  it(`${reduced} exposes the named stage and freezes on each step end`, async () => {
    styles(tokens);
    const full = await mountThings(tag, input);
    const frames: unknown[] = [];
    for (const time of profile.times) {
      await full.seek(time);
      frames.push(scenePaintRecords(sceneStage(full)));
    }
    full.remove();
    await commands.emulateReducedMotion('reduce');
    try {
      const scope = document.createElement('main');
      document.body.append(scope);
      const scene = await mountThings(tag, input, scope, 'auto');
      await expect.element(page.getByRole('img', { name })).toBeVisible();
      for (const [step, line] of input.say.entries()) {
        await scene.goToStep(step);
        await scene.pause();
        expect(caption(scene)).toBe(line);
        expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(line);
        const normalized = (paint: unknown) =>
          JSON.stringify(paint).replace(/kimen-lens-\d+/gu, 'lens');
        expect(normalized(scenePaintRecords(sceneStage(scene)))).toBe(normalized(frames[step]));
      }
      await expectAccessible(scope);
    } finally {
      await commands.emulateReducedMotion(null);
    }
  });

  it(`${keyboard} advances on Space and retains visible keyboard focus`, async () => {
    styles(tokens);
    const scene = await mountThings(tag, input, document.body, 'reduced');
    const timeline = scene.shadowRoot?.querySelector('input');
    const next = [...(scene.shadowRoot?.querySelectorAll('button') ?? [])].find(
      (button) => button.textContent === 'Next step',
    );
    if (!timeline || !next) throw new Error('Missing playback controls');
    timeline.focus();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(scene.shadowRoot?.activeElement).toBe(next);
    await userEvent.keyboard(' ');
    await changed(() => caption(scene) === input.say[1]);
    expect(scene.shadowRoot?.activeElement).toBe(next);
    expect(getComputedStyle(next).outlineStyle).toBe('solid');
  });

  it(`${theme} applies a paint override only on the chosen part`, async () => {
    styles(tokens);
    const scene = await mountThings(tag, input);
    const { step, part, other, token, target } = suite.override;
    await scene.seek(profile.times[step] ?? 0);
    const svg = sceneStage(scene);
    const picked = svg.querySelector(`[part="${part}"] ${target}`);
    const unaffected = svg.querySelector(`[part="${other}"] ${target}`);
    if (!picked || !unaffected) throw new Error('Missing paint witness');
    const original = getComputedStyle(unaffected).fill;
    styles(`${tag}::part(${part}) { ${token}: rgb(20, 40, 60); }`);
    expect(getComputedStyle(picked).fill).toBe('rgb(20, 40, 60)');
    expect(getComputedStyle(unaffected).fill).toBe(original);
  });

  it('matches the authored placement and visibility at each held reference frame', async (context) => {
    const captures = Object.entries(suite.captured).sort(([a], [b]) => a.localeCompare(b));
    if (!captures.length && !(await commands.referenceGateArmed()))
      context.skip('Reference capture pending on a browser-capable checkout');
    expect(captures).toHaveLength(profile.times.length);
    styles(tokens);
    const parent = document.createElement('section');
    parent.setAttribute('data-ki-theme', 'onmars');
    parent.setAttribute('data-ki-color-scheme', 'light');
    document.body.append(parent);
    const scene = await mountThings(tag, input, parent);
    for (const [index, time] of profile.times.entries()) {
      await scene.seek(time);
      const played = scenePaintRecords(sceneStage(scene)) as PaintRecord[];
      const authored = captures[index]?.[1] as PaintRecord[];
      for (const mark of suite.reference) {
        const original = markAt(authored, mark.part, mark.kind);
        const current = markAt(played, mark.selector ?? mark.part, mark.kind);
        const held = (record: PaintRecord) => record.effects.every(({ opacity }) => opacity > 0.5);
        if (!mark.skipVisibility) expect(held(current), mark.part).toBe(held(original));
        if (!held(original) || !held(current)) continue;
        if (mark.path) {
          expect(pathCommands(current.geometry['d']), `${mark.part} path`).toEqual(
            pathCommands(original.geometry['d']),
          );
        }
        if (mark.draw) {
          expect(drawFraction(current), `${mark.part} draw`).toBeCloseTo(drawFraction(original), 3);
        }
        // An undrawn stroke can use the scene's neutral connector role before its accent cue.
        if (!mark.draw || drawFraction(original) > 0) {
          for (const key of mark.paint ?? []) {
            expect(current.paint[key], `${mark.part} ${key}`).toBe(original.paint[key]);
          }
        }
        for (const key of mark.keys)
          expect(Number(current.geometry[key]), `${mark.part} ${key}`).toBeCloseTo(
            Number(original.geometry[key]),
            1,
          );
        if (mark.worldCenter) {
          const [x, y] = center(original);
          const [actualX, actualY] = center(current);
          expect(actualX).toBeCloseTo(x, 1);
          expect(actualY).toBeCloseTo(y, 1);
        } else {
          expect(current.transform).toEqual(original.transform);
        }
      }
    }
  });
}
