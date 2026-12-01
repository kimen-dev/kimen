import { afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import tokens from '../../tokens/dist/css/tokens.css?raw';
import type { SceneDescriptor } from '../src/contracts/scene-definition.js';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { sceneIssueText, validateScene } from '../src/contracts/scene-validation.js';
import { stepEnd } from '../src/player/player-clock.js';
import { caption, changed } from './fixture.js';
import { examples } from './fixtures/compose-time.js';

export type SceneHost = HTMLElement & {
  spec: string;
  autoplay: boolean;
  loop: boolean;
  motion: string;
  locale: string;
  play(): Promise<void>;
  pause(): Promise<void>;
  seek(seconds: number): Promise<void>;
  goToStep(index: number): Promise<void>;
};

export function stageOf(scene: SceneHost): SVGSVGElement {
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error(`Missing stage for ${scene.localName}`);
  return svg;
}

export async function mountScene(
  id: string,
  spec: unknown,
  parent: HTMLElement = document.body,
  motion = 'full',
): Promise<SceneHost> {
  const scene = document.createElement(`ki-scene-${id}`) as SceneHost;
  Object.assign(scene, { spec: JSON.stringify(spec), autoplay: false, loop: false, motion });
  scene.style.inlineSize = '640px';
  scene.style.maxInlineSize = '100%';
  parent.append(scene);
  await changed(() => Boolean(scene.shadowRoot?.querySelector('svg')));
  return scene;
}

function paintOwner(stage: SVGSVGElement, part: string): SVGElement {
  const owner = stage.querySelector<SVGElement>(`[part="${part}"]`);
  if (!owner) throw new Error(`Missing part ${part}`);
  return owner;
}

export function painted(element: SVGElement, svg: SVGSVGElement): number {
  let opacity = 1;
  for (let node: Element | null = element; node && node !== svg; node = node.parentElement) {
    opacity *= Number(getComputedStyle(node).opacity);
  }
  const style = getComputedStyle(element);
  if (style.stroke !== 'none') {
    opacity *= Number(style.strokeOpacity);
    if (
      element.getAttribute('pathLength') === '1' &&
      Number.parseFloat(style.strokeDashoffset) >= 1
    )
      return 0;
  }
  return opacity;
}

function install(css: string): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = css;
  document.body.append(style);
  return style;
}

interface Options {
  id: keyof typeof examples;
  descriptor: SceneDescriptor;
  define: () => void;
  scenarios: readonly [
    play: string,
    geometry: string,
    invalid: string,
    reduced: string,
    part: string,
    keyboard: string,
    a11y: string,
  ];
  override: {
    target: string;
    peer: string;
    token: string;
    property: 'fill' | 'stroke';
    child?: string;
  };
}

export function runComposeTimeBrowserSuite({
  id,
  descriptor,
  define,
  scenarios,
  override,
}: Options): void {
  const { card, max, min, invalid } = examples[id];
  const [play, geometry, invalidId, reduced, part, keyboard, a11y] = scenarios;
  const schedule = sceneSchedule(descriptor, card.data);

  beforeAll(define);
  afterEach(() => {
    document.body.replaceChildren();
  });

  it(`${play} plays all timed captions and ends on the completed frame`, async () => {
    install(tokens);
    const scene = await mountScene(id, card);
    scene.style.setProperty('--ki-scene-tempo', '0.25');
    scene.style.setProperty('--ki-scene-hold', '0');
    const visited = [{ index: 0, say: caption(scene) }];
    scene.addEventListener('ki-step', (event) => {
      const { index, say } = (event as CustomEvent<{ index: number; say: string }>).detail;
      expect(caption(scene)).toBe(say);
      visited.push({ index, say });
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
    await changed(() => ended, 7000);
    expect(visited).toEqual(card.say.map((say, index) => ({ index, say })));
    const paint = scenePaintRecords(stageOf(scene));
    await scene.seek(0);
    await scene.seek(schedule.duration);
    expect(scenePaintRecords(stageOf(scene))).toEqual(paint);
  });

  it(`${geometry} fits visible labels and marks across the count range`, async () => {
    install(tokens);
    for (const spec of [min, max]) {
      const scene = await mountScene(id, spec);
      const schedule = sceneSchedule(descriptor, spec.data);
      const svg = stageOf(scene);
      const box = svg.getBoundingClientRect();
      for (const index of schedule.steps.keys()) {
        await scene.seek(stepEnd(schedule, index));
        const visible = Array.from(
          svg.querySelectorAll<SVGGraphicsElement>('text, rect, circle'),
        ).filter((element) => !element.closest('defs, marker') && painted(element, svg) > 0);
        expect(visible.length).toBeGreaterThan(0);
        for (const mark of visible) {
          expect(mark.getBoundingClientRect().left).toBeGreaterThanOrEqual(box.left - 0.1);
          expect(mark.getBoundingClientRect().right).toBeLessThanOrEqual(box.right + 0.1);
          expect(mark.getBoundingClientRect().top).toBeGreaterThanOrEqual(box.top - 0.1);
          expect(mark.getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom + 0.1);
        }
      }
      expect(caption(scene)).toBe(spec.say.at(-1));
      scene.remove();
    }
  });

  it(`${invalidId} fails closed and exposes all validation errors together`, async () => {
    const scene = await mountScene(id, card);
    scene.spec = JSON.stringify(invalid);
    await changed(() => Boolean(scene.shadowRoot?.querySelector('[role="alert"]')));
    expect(
      scene.shadowRoot?.querySelector('[part="stage"], [part="controls"], [part="caption"]'),
    ).toBeNull();
    const diagnostics = [...(scene.shadowRoot?.querySelectorAll('[role="alert"] li') ?? [])].map(
      (node) => node.textContent,
    );
    expect(diagnostics).toEqual(validateScene(descriptor, invalid).issues.map(sceneIssueText));
    expect(diagnostics).toHaveLength(3);
  });

  it(`${reduced} selects the same paint as every completed full-motion step`, async () => {
    install(tokens);
    const scene = await mountScene(id, card, document.body, 'reduced');
    const witness = await mountScene(id, card);
    for (const [index, [start]] of schedule.steps.entries()) {
      await scene.goToStep(index);
      await scene.pause();
      await witness.seek(stepEnd(schedule, index));
      expect(caption(scene)).toBe(card.say[index]);
      expect(scenePaintRecords(stageOf(scene))).toEqual(scenePaintRecords(stageOf(witness)));
      await scene.seek(start + 0.1);
      expect(scenePaintRecords(stageOf(scene))).toEqual(scenePaintRecords(stageOf(witness)));
    }
  });

  it(`${part} applies a single part paint override`, async () => {
    install(tokens);
    const scene = await mountScene(id, card);
    await scene.seek(stepEnd(schedule, 0));
    const svg = stageOf(scene);
    const element = (id: string) => {
      const owner = paintOwner(svg, id);
      return override.child ? (owner.querySelector(override.child) ?? owner) : owner;
    };
    const peer = getComputedStyle(element(override.peer))[override.property];
    const previous = getComputedStyle(element(override.target))[override.property];
    install(`ki-scene-${id}::part(${override.target}) { ${override.token}: rgb(20, 40, 60); }`);
    expect(getComputedStyle(element(override.target))[override.property]).toBe('rgb(20, 40, 60)');
    expect(getComputedStyle(element(override.target))[override.property]).not.toBe(previous);
    expect(getComputedStyle(element(override.peer))[override.property]).toBe(peer);
  });

  it(`${keyboard} ${a11y} respects keyboard focus and announces the named scene’s current step`, async () => {
    install(tokens);
    const scene = await mountScene(id, card, document.body, 'reduced');
    const timeline = scene.shadowRoot?.querySelector('input');
    const button = page.getByRole('button', { name: 'Next step' }).element();
    timeline?.focus();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(scene.shadowRoot?.activeElement).toBe(button);
    await userEvent.keyboard(' ');
    await expect.element(page.getByRole('img', { name: descriptor.name })).toBeVisible();
    expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(card.say[1]);
    expect(scene.shadowRoot?.querySelector('[aria-current="step"]')?.textContent).toBe('Step 2');
    expect(scene.shadowRoot?.activeElement).toBe(button);
    expect(getComputedStyle(button).outlineStyle).toBe('solid');
    expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
    expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
  });
}
