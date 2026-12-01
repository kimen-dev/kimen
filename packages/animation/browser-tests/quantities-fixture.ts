import { afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only accessibility harness.
import { expectAccessible } from '../../elements/browser-tests/axe.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only SVG comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';

import { caption, changed } from './fixture.js';
import { sceneTextContrast } from './quantities-paint.js';

export interface QuantitiesInput {
  type: string;
  data: object;
  say: readonly string[];
}

interface QuantitiesElement extends HTMLElement {
  spec: string;
  autoplay: boolean;
  loop: boolean;
  motion: 'auto' | 'full' | 'reduced';
  seek(time: number): Promise<void>;
  goToStep(index: number): Promise<void>;
  pause(): Promise<void>;
}

export async function mountQuantities(
  tag: string,
  spec: QuantitiesInput,
  parent: HTMLElement = document.body,
  beforeConnect?: (scene: QuantitiesElement) => void,
): Promise<QuantitiesElement> {
  const scene = document.createElement(tag) as QuantitiesElement;
  scene.autoplay = false;
  scene.loop = false;
  scene.motion = 'full';
  scene.spec = JSON.stringify(spec);
  beforeConnect?.(scene);
  parent.append(scene);
  await changed(() => caption(scene) === spec.say[0]);
  return scene;
}

export function stageSvg(scene: HTMLElement): SVGSVGElement {
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing scene stage');
  return svg;
}

interface BehaviorFixture {
  tag: string;
  name: string;
  define: () => void;
  example: QuantitiesInput;
  times: readonly number[];
  scenarios: readonly [string, string, string, string, string, string];
  part: string;
  ink: string;
  partStep: number;
  invalid: object;
  errors: readonly string[];
}

export function runQuantitiesBehavior(fixture: BehaviorFixture): void {
  const { tag, name, define, example, times, scenarios, part, ink, partStep, invalid, errors } =
    fixture;
  const [play, reduce, keyboard, accessibility, theming, validation] = scenarios;
  const mount = () => mountQuantities(tag, example);
  beforeAll(define);
  afterEach(() => {
    document.body.replaceChildren();
  });

  function stylesheet(css: string): void {
    const style = document.createElement('style');
    style.textContent = css;
    document.body.append(style);
  }

  it(`${play} plays each step with the corresponding caption`, async () => {
    const visited: { index: number; say: string; caption: ReturnType<typeof caption> }[] = [];
    let completed = 0;
    const scene = await mountQuantities(tag, example, document.body, (element) => {
      element.style.setProperty('--ki-scene-tempo', '0.25');
      element.style.setProperty('--ki-scene-hold', '0');
      element.addEventListener('ki-step', (event) => {
        const { index, say } = (event as CustomEvent<{ index: number; say: string }>).detail;
        visited.push({ index, say, caption: caption(element) });
      });
      element.addEventListener('ki-end', () => {
        completed += 1;
      });
    });
    expect(visited).toEqual([{ index: 0, say: example.say[0], caption: example.say[0] }]);
    await userEvent.click(page.getByRole('button', { name: 'Play', exact: true }));
    await changed(() => completed > 0, 5000);
    await scene.pause();
    expect(completed).toBe(1);
    expect(visited).toEqual(example.say.map((say, index) => ({ index, say, caption: say })));
  });

  it(`${reduce} holds every step end and its caption under reduced motion`, async () => {
    stylesheet(base);
    const scene = await mount();
    const expected = [];
    for (const time of times) {
      await scene.seek(time);
      expected.push(scenePaintRecords(stageSvg(scene)));
    }
    await commands.emulateReducedMotion('reduce');
    scene.motion = 'auto';
    try {
      for (const [index, frame] of expected.entries()) {
        await scene.goToStep(index);
        expect(caption(scene)).toBe(example.say[index]);
        expect(scenePaintRecords(stageSvg(scene))).toEqual(frame);
      }
    } finally {
      await commands.emulateReducedMotion(null);
    }
  });

  it(`${keyboard} ${accessibility} uses Space on Next step and exposes the stage and live narration`, async () => {
    stylesheet(base);
    const auditRoot = document.createElement('main');
    auditRoot.style.backgroundColor = 'var(--ki-surface-base)';
    document.body.append(auditRoot);
    const scene = await mountQuantities(tag, example, auditRoot);
    const next = [
      ...(scene.shadowRoot?.querySelectorAll<HTMLButtonElement>('[part="controls"] button') ?? []),
    ].find((button) => button.textContent === 'Next step');
    const slider = scene.shadowRoot?.querySelector('input');
    if (!next || !slider) throw new Error('Missing playback controls');
    slider.focus();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(scene.shadowRoot?.activeElement).toBe(next);
    await userEvent.keyboard(' ');
    expect(document.activeElement).toBe(scene);
    expect(scene.shadowRoot?.activeElement).toBe(next);
    expect(getComputedStyle(next).outlineStyle).toBe('solid');
    await expect.element(page.getByRole('img', { name, exact: true })).toBeVisible();
    expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(
      example.say[1],
    );
    expect(scene.shadowRoot?.querySelector('[aria-current="step"]')?.textContent).toBe('Step 2');
    await scene.pause();
    // Stencil exposes @Element() as scene.host. Axe treats a node with a host
    // property as a ShadowRoot; resolving the same scene by selector audits its tree.
    expect(document.querySelector(tag)).toBe(scene);
    const svg = stageSvg(scene);
    const surface = getComputedStyle(svg).backgroundColor;
    await expectAccessible(tag, {
      verifySvgTextContrast: (text) =>
        text.ownerSVGElement === svg && sceneTextContrast(text, surface) >= 4.5,
    });
  });

  it(`${theming} restyles only the selected text part`, async () => {
    stylesheet(base);
    const scene = await mount();
    await scene.seek(times[partStep] ?? 0);
    const svg = stageSvg(scene);
    const label = svg.querySelector(`[part="${part}"] text`);
    if (!label) throw new Error('Missing text part');
    const others = [...svg.querySelectorAll('text, circle, path, rect')].filter(
      (node) => node !== label,
    );
    const colors = others.map((node) => getComputedStyle(node).fill);
    stylesheet(`${tag}::part(${part}) { ${ink}: rgb(20, 40, 60); }`);
    expect(getComputedStyle(label).fill).toBe('rgb(20, 40, 60)');
    expect(others.map((node) => getComputedStyle(node).fill)).toEqual(colors);
    expect(caption(scene)).toBe(example.say[partStep]);
  });

  it(`${validation} clears the stage and reports all invalid fields`, async () => {
    const scene = await mount();
    const say = tag === 'ki-scene-scale-ladder' ? ['Extra', 'Extra', 'Extra'] : ['Short'];
    scene.spec = JSON.stringify({ ...example, data: invalid, say });
    await changed(() => !!scene.shadowRoot?.querySelector('[role="alert"]'));
    expect(scene.shadowRoot?.querySelector('[part="stage"], [part="controls"]')).toBeNull();
    const issues = [...(scene.shadowRoot?.querySelectorAll('[role="alert"] li') ?? [])].map(
      (item) => item.textContent.split(' ')[0],
    );
    expect(issues).toEqual(errors);
  });
}
