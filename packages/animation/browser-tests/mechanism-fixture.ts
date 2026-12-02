import { afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser test harness.
import { expectAccessible } from '../../elements/browser-tests/axe.js';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
import { caption, changed, holdFrame } from './fixture.js';

export interface SceneInput {
  readonly type: string;
  readonly data: unknown;
  readonly say: readonly string[];
}

interface Scene extends HTMLElement {
  motion: 'auto' | 'full' | 'reduced';
  seek(time: number): Promise<void>;
  goToStep(index: number): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
}

export function paintStyles(css: string): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = css;
  document.body.append(style);
  return style;
}

export async function mountMechanism(
  input: SceneInput,
  {
    parent = document.body,
    motion = 'reduced',
    invalid = false,
  }: {
    parent?: HTMLElement;
    motion?: Scene['motion'];
    invalid?: boolean;
  } = {},
): Promise<Scene> {
  const scene = document.createElement(`ki-scene-${input.type}`) as Scene;
  scene.setAttribute('autoplay', 'false');
  scene.setAttribute('loop', 'false');
  scene.setAttribute('motion', motion);
  scene.setAttribute('spec', JSON.stringify(input));
  parent.append(scene);
  await changed(() => !!scene.shadowRoot?.querySelector(invalid ? '[role="alert"]' : 'svg'));
  return scene;
}

export function stageOf(scene: Scene): SVGSVGElement {
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing mechanism stage');
  return svg;
}

function visibleText(svg: SVGSVGElement): SVGTextElement[] {
  return Array.from(svg.querySelectorAll('text')).filter(
    (text) =>
      text.textContent && Number(getComputedStyle(text.closest('[part]') ?? text).opacity) > 0.99,
  );
}

interface Case {
  readonly ids: readonly [
    play: string,
    layout: string,
    validation: string,
    reduced: string,
    keyboard: string,
    a11y: string,
    theme: string,
  ];
  readonly name: string;
  readonly example: SceneInput;
  readonly define: () => void;
  readonly ends: readonly number[];
  readonly variants: readonly { input: SceneInput; parts: readonly string[] }[];
  readonly invalid: SceneInput;
  readonly diagnostics: readonly string[];
  readonly restyle: readonly [
    target: string,
    unaffected: string,
    token: string,
    property: 'fill' | 'stroke',
  ];
}

export function mechanismContract(options: Case): void {
  const { ids, name, example } = options;
  beforeAll(options.define);
  afterEach(() => {
    document.body.replaceChildren();
  });

  it(`${ids[0]} plays every authored step with its caption`, async () => {
    paintStyles(base);
    const scene = await mountMechanism(example, { motion: 'full' });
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
    await page.getByRole('img', { name }).click();
    await done;
    expect(visited).toEqual(example.say);
  });

  it(`${ids[1]} fits the boundary data inside the stage`, async () => {
    paintStyles(base);
    for (const { input, parts } of options.variants) {
      const scene = await mountMechanism(input);
      await scene.goToStep(input.say.length - 1);
      const svg = stageOf(scene);
      const stage = svg.getBoundingClientRect();
      expect(caption(scene)).toBe(input.say.at(-1));
      for (const part of parts) {
        const node = svg.querySelector(`[part="${part}"]`);
        expect(node, part).not.toBeNull();
        if (node) expect(Number(getComputedStyle(node).opacity), part).toBe(1);
      }
      const text = visibleText(svg);
      expect(text.length).toBeGreaterThan(0);
      for (const mark of text) {
        const bounds = mark.getBoundingClientRect();
        expect(bounds.left, mark.textContent).toBeGreaterThanOrEqual(stage.left - 1);
        expect(bounds.right, mark.textContent).toBeLessThanOrEqual(stage.right + 1);
        expect(bounds.top, mark.textContent).toBeGreaterThanOrEqual(stage.top - 1);
        expect(bounds.bottom, mark.textContent).toBeLessThanOrEqual(stage.bottom + 1);
      }
      scene.remove();
    }
  });

  it(`${ids[2]} fails closed and exposes every diagnostic`, async () => {
    paintStyles(base);
    const scene = await mountMechanism(options.invalid, { invalid: true });
    const alerts = Array.from(
      scene.shadowRoot?.querySelectorAll('[role="alert"] li') ?? [],
      (node) => node.textContent,
    );
    expect(alerts).toEqual(options.diagnostics);
    expect(
      scene.shadowRoot?.querySelector('[part="stage"], [part="controls"], [part="caption"]'),
    ).toBeNull();
  });

  it(`${ids[3]} holds each complete frame in reduced motion`, async () => {
    paintStyles(base);
    const full = await mountMechanism(example, { motion: 'full' });
    const expected = [];
    for (const time of options.ends) {
      await full.seek(time);
      expected.push(scenePaintRecords(stageOf(full)));
    }
    full.remove();
    const scene = await mountMechanism(example);
    scene.style.setProperty('--ki-scene-tempo', '0.25');
    scene.style.setProperty('--ki-scene-hold', '0');
    const states = [scenePaintRecords(stageOf(scene))];
    const narration = [caption(scene)];
    scene.addEventListener('ki-step', () => {
      states.push(scenePaintRecords(stageOf(scene)));
      narration.push(caption(scene));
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
    expect(narration).toEqual(example.say);
    expect(states).toEqual(expected);
  });

  it(`${ids[4]} advances using Enter and retains focus`, async () => {
    paintStyles(base);
    const scene = await mountMechanism(example);
    const next = page.getByRole('button', { name: 'Next step' });
    const button = next.element() as HTMLButtonElement;
    button.focus();
    await userEvent.keyboard('{Enter}');
    await changed(() => caption(scene) === example.say[1]);
    expect(scene.shadowRoot?.activeElement).toBe(button);
    expect(getComputedStyle(button).outlineStyle).toBe('solid');
    expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
  });

  it(`${ids[5]} exposes the stage and polite narration`, async () => {
    paintStyles(base);
    const fixture = document.createElement('main');
    document.body.append(fixture);
    const scene = await mountMechanism(example, { parent: fixture });
    await expect.element(page.getByRole('img', { name })).toBeVisible();
    const description = scene.shadowRoot?.querySelector('[aria-live="polite"]');
    expect(description?.textContent).toBe(example.say[0]);
    await scene.goToStep(1);
    expect(description?.textContent).toBe(example.say[1]);
    await holdFrame(scene, options.ends[1]);
    await expectAccessible(fixture);
  });

  it(`${ids[6]} restyles only the selected scene part`, async () => {
    paintStyles(base);
    const scene = await mountMechanism(example);
    await scene.goToStep(example.say.length - 1);
    const svg = stageOf(scene);
    const [target, unaffected, token, property] = options.restyle;
    function paint(part: string) {
      const node = svg.querySelector(`[part="${part}"]`);
      if (!node) throw new Error(`Missing themed part ${part}`);
      return getComputedStyle(node.querySelector('rect, text') ?? node)[property];
    }
    const original = paint(unaffected);
    expect(paint(target)).not.toBe('rgb(20, 40, 60)');
    paintStyles(
      `ki-scene-${example.type}::part(${target}) { --ki-scene-${token}: rgb(20, 40, 60); }`,
    );
    expect(paint(target)).toBe('rgb(20, 40, 60)');
    expect(paint(unaffected)).toBe(original);
  });
}
