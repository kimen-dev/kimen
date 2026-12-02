import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token fixture.
import base from '../../tokens/dist/css/tokens.css?raw';
import type { SceneDescriptor, SceneSpec } from '../src/contracts/scene-definition.js';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { sceneIssueText, validateScene } from '../src/contracts/scene-validation.js';
import { stepEnd } from '../src/player/player-clock.js';
import { caption, changed } from './fixture.js';

export const tokenCss = base;

interface SceneElement extends HTMLElement {
  autoplay: boolean;
  loop: boolean;
  motion: 'auto' | 'full' | 'reduced';
  spec: string;
  seek(time: number): Promise<void>;
  goToStep(index: number): Promise<void>;
  play(): Promise<void>;
}

export interface SceneCase {
  readonly descriptor: SceneDescriptor;
  readonly input: {
    readonly type: string;
    readonly data: unknown;
    readonly say: readonly string[];
  };
  readonly define: () => void;
}

export function stylesheet(css: string, parent: HTMLElement = document.body): void {
  const style = document.createElement('style');
  style.textContent = css;
  parent.append(style);
}

export async function mountScene(
  id: string,
  spec: unknown,
  parent: HTMLElement = document.body,
  motion: SceneElement['motion'] = 'full',
): Promise<SceneElement> {
  const scene = document.createElement(`ki-scene-${id}`) as SceneElement;
  scene.autoplay = false;
  scene.loop = false;
  scene.motion = motion;
  scene.spec = JSON.stringify(spec);
  scene.style.inlineSize = '640px';
  scene.style.setProperty('--ki-scene-tempo', '0.25');
  scene.style.setProperty('--ki-scene-hold', '0');
  parent.append(scene);
  await changed(() => scene.shadowRoot?.querySelector('[part="stage"]') != null);
  return scene;
}

export function stage(scene: HTMLElement): SVGSVGElement {
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing stage');
  return svg;
}

function specWithData(descriptor: SceneDescriptor, data: unknown): SceneSpec<unknown> {
  const schedule = sceneSchedule(descriptor, data);
  return {
    type: descriptor.id,
    data,
    say: schedule.steps.map((_, index) => `Caption ${String(index + 1)}.`),
  };
}

export async function checkPlayback({ descriptor, input }: SceneCase): Promise<void> {
  const scene = await mountScene(descriptor.id, input);
  await expect.element(page.getByRole('img', { name: descriptor.name })).toBeVisible();
  expect(caption(scene)).toBe(input.say[0]);
  const live = () =>
    scene.shadowRoot?.querySelector('[part="caption"][aria-live="polite"]')?.textContent;
  const seen = [live()];
  scene.addEventListener('ki-step', () => {
    seen.push(live());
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
  expect(seen).toEqual(input.say);
}

export async function checkBounds(
  { descriptor }: SceneCase,
  data: unknown,
  ids: readonly string[],
  largeRtl = false,
): Promise<void> {
  const parent = document.createElement('div');
  if (largeRtl) {
    parent.dir = 'rtl';
    parent.lang = 'ar';
    parent.style.setProperty('--ki-scene-font-scale', '2');
  }
  document.body.append(parent);
  const scene = await mountScene(descriptor.id, specWithData(descriptor, data), parent);
  const schedule = sceneSchedule(descriptor, data);
  await scene.seek(schedule.duration);
  const svg = stage(scene);
  const bounds = svg.getBoundingClientRect();
  for (const id of ids) {
    const node = svg.querySelector(`[part="${id}"]`);
    expect(node, id).not.toBeNull();
    expect(getComputedStyle(node ?? svg).opacity, id).toBe('1');
    if (largeRtl) {
      const label = node?.querySelector('text');
      expect(label?.textContent.trim(), id).toMatch(/\S/u);
      expect(label?.getAttribute('direction'), id).toBe('rtl');
      expect(label?.getBBox().width, id).toBeGreaterThan(0);
    }
  }
  for (const text of svg.querySelectorAll('text')) {
    const box = text.getBoundingClientRect();
    expect(box.left, text.textContent).toBeGreaterThanOrEqual(bounds.left - 0.1);
    expect(box.right, text.textContent).toBeLessThanOrEqual(bounds.right + 0.1);
    expect(box.top, text.textContent).toBeGreaterThanOrEqual(bounds.top - 0.1);
    expect(box.bottom, text.textContent).toBeLessThanOrEqual(bounds.bottom + 0.1);
  }
  parent.remove();
}

export async function checkInvalid({ descriptor, input }: SceneCase, data: unknown): Promise<void> {
  const scene = await mountScene(descriptor.id, input);
  const bad = { type: descriptor.id, data, say: [] };
  const expected = validateScene(descriptor, bad).issues.map(sceneIssueText);
  expect(expected.length).toBeGreaterThan(1);
  scene.spec = JSON.stringify(bad);
  await changed(() => scene.shadowRoot?.querySelector('[role="alert"]') != null);
  expect(
    [...(scene.shadowRoot?.querySelectorAll('[role="alert"] li') ?? [])].map(
      (node) => node.textContent,
    ),
  ).toEqual(expected);
  expect(
    scene.shadowRoot?.querySelector('[part="stage"], [part="caption"], [part="controls"]'),
  ).toBeNull();
}

export async function checkReduced({ descriptor, input }: SceneCase): Promise<void> {
  // Keep the two stages in the same viewport position, including text that has
  // not painted yet. Firefox can return a viewport-relative matrix for that text.
  const comparison = document.createElement('div');
  comparison.style.display = 'grid';
  document.body.append(comparison);
  const full = await mountScene(descriptor.id, input, comparison);
  full.style.gridArea = '1 / 1';
  const reduced = await mountScene(descriptor.id, input, comparison, 'reduced');
  reduced.style.gridArea = '1 / 1';
  const schedule = sceneSchedule(descriptor, input.data);
  for (const [index] of schedule.steps.entries()) {
    await full.seek(stepEnd(schedule, index));
    await reduced.goToStep(index);
    expect(scenePaintRecords(stage(reduced))).toEqual(scenePaintRecords(stage(full)));
    expect(caption(reduced)).toBe(input.say[index]);
    expect(stage(reduced).getAnimations({ subtree: true })).toEqual([]);
  }
}

export async function checkKeyboard({ descriptor, input }: SceneCase): Promise<void> {
  const scene = await mountScene(descriptor.id, input);
  const timeline = page
    .getByRole('slider', { name: 'Timeline', exact: true })
    .element() as HTMLInputElement;

  const next = page.getByRole('button', { name: 'Next step', exact: true });
  timeline.focus();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  expect(scene.shadowRoot?.activeElement).toBe(next.element());
  await userEvent.keyboard(' ');
  expect(caption(scene)).toBe(input.say[1]);
  expect(scene.shadowRoot?.activeElement).toBe(next.element());
  expect(getComputedStyle(next.element()).outlineStyle).toBe('solid');
}

export async function checkPart(
  { descriptor, input }: SceneCase,
  target: string,
  unaffected: string,
  time: number,
  selector: string,
  role: 'node' | 'mark',
): Promise<void> {
  const scene = await mountScene(descriptor.id, input);
  await scene.seek(time);
  const svg = stage(scene);
  const fill = (id: string) =>
    getComputedStyle(svg.querySelector(`[part="${id}"]${selector}`) ?? svg).fill;
  const before = fill(unaffected);
  const first = fill(target);
  stylesheet(`ki-scene-${descriptor.id}::part(${target}) { --ki-scene-${role}: rgb(20, 40, 60); }`);
  expect(first).not.toBe('rgb(20, 40, 60)');
  expect(fill(target)).toBe('rgb(20, 40, 60)');
  expect(fill(unaffected)).toBe(before);
}
