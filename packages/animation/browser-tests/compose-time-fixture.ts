import { afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture.
import { expectAccessible } from '../../elements/browser-tests/axe.js';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import tokens from '../../tokens/dist/css/tokens.css?raw';
import type { SceneDescriptor } from '../src/contracts/scene-definition.js';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { sceneIssueText, validateScene } from '../src/contracts/scene-validation.js';
import { stepEnd } from '../src/player/player-clock.js';
import { caption, changed, holdFrame } from './fixture.js';
import { examples } from './fixtures/compose-time.js';
import { type Paint, visible } from './reference-paint.js';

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
  if (style.visibility !== 'visible') return 0;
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

const numbered = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}${String(index)}`);

function expectHeldParts(scene: SceneHost, id: keyof typeof examples, step: number): void {
  const svg = stageOf(scene);
  const records = (scenePaintRecords(svg) as Paint[]).filter(visible);
  const check = (scope: RegExp, expected: readonly string[]) => {
    const parts = new Set(records.map(({ part }) => part).filter((part) => scope.test(part)));
    expect(parts, `${id} cue ${String(step + 1)} ${String(scope)}`).toEqual(new Set(expected));
  };
  switch (id) {
    case 'part-whole': {
      check(
        /^(w|tot2?|[snp]\d+)$/u,
        step === 0
          ? ['w', 'tot']
          : [
              ...numbered('s', 4),
              ...numbered('n', 4),
              ...numbered('p', 4),
              ...(step === 3 ? ['tot2'] : []),
            ],
      );
      if (step > 0) {
        // The card holds the first share 15 stage units left of its joined position.
        const transform = records.find(({ part }) => part === 's0')?.transform;
        expect(transform).toEqual([1, 0, 0, 1, step === 3 ? 0 : -15, 0]);
        expect(paintOwner(svg, 'n1').querySelector('text')?.style.fill).toBe(
          step === 2 ? 'var(--_scene-accent-text)' : 'var(--_scene-ink-muted)',
        );
      }
      break;
    }
    case 'waterfall': {
      const shown = [1, 2, 3, 5, 6][step] ?? 0;
      check(/^[bnv]\d+$/u, [
        ...numbered('b', shown),
        ...numbered('n', shown),
        ...numbered('v', shown),
      ]);
      check(/^c\d+$/u, numbered('c', Math.min(shown, 5)));
      if (step === 4) expect(paintOwner(svg, 'b5').style.fill).toBe('var(--_scene-accent)');
      break;
    }
    case 'timeline': {
      const shown = [0, 2, 4, 5][step] ?? 0;
      check(/^(ax|ph|(?:m|k|date|event)\d+|era(?:-t)?)$/u, [
        'ax',
        'ph',
        ...numbered('m', shown),
        ...numbered('k', shown),
        ...numbered('date', shown),
        ...numbered('event', shown),
        ...(step >= 2 ? ['era', 'era-t'] : []),
      ]);
      // The card's playhead stops at the 1990, 1996, 2008 and 2015 positions
      // on its 550-unit, 26-year scale, measured from the first stop.
      const translations = [0, 126.923, 380.769, 528.846];
      const ph = records.find(({ part }) => part === 'ph');
      expect(Number(ph?.transform[4])).toBeCloseTo(translations[step] ?? 0, 2);
      break;
    }
    case 'trend':
      check(/^(ax|lx|ly|ln|d\d+|co(?:-l)?|ref|gap|gt)$/u, [
        'ax',
        'lx',
        'ly',
        'ln',
        ...numbered('d', 12),
        ...(step >= 1 ? ['co', 'co-l'] : []),
        ...(step >= 2 ? ['ref'] : []),
        ...(step >= 3 ? ['gap', 'gt'] : []),
      ]);
      break;
    case 'exponential': {
      const day = [0, 2, 4, 6][step] ?? 0;
      check(/^l\d+$/u, numbered('l', day + 1));
      check(/^r\d+$/u, numbered('r', 2 ** day));
      expect(records.find(({ part }) => part === 'nl')?.text).toBe(String(day + 1));
      expect(records.find(({ part }) => part === 'nr')?.text).toBe(String(2 ** day));
      expect(records.find(({ part }) => part === 'day')?.text).toBe(
        examples.exponential.card.data.day.replace('{n}', String(day)),
      );
      break;
    }
    case 'states': {
      const nodes = numbered('s', 4);
      check(/^(sc|ec|[saec]\d+)$/u, [
        ...nodes,
        'sc',
        'ec',
        ...numbered('a', 3),
        ...numbered('e', 3),
        'c0',
        'c1',
      ]);
      expect(
        nodes.filter(
          (part) =>
            paintOwner(svg, part).querySelector('rect')?.style.fill === 'var(--_scene-accent-soft)',
        ),
      ).toEqual([`s${String(Math.min(step, 3))}`]);
      break;
    }
  }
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
    for (const index of schedule.steps.keys()) {
      await scene.seek(stepEnd(schedule, index));
      expect(caption(scene)).toBe(card.say[index]);
      expectHeldParts(scene, id, index);
    }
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
          svg.querySelectorAll<SVGGraphicsElement>('text, rect, circle, path'),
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
      expectHeldParts(scene, id, index);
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
    const scope = document.createElement('main');
    scope.style.backgroundColor = 'var(--ki-surface-base)';
    document.body.append(scope);
    const scene = await mountScene(id, card, scope, 'reduced');
    const timeline = page
      .getByRole('slider', { name: 'Timeline', exact: true })
      .element() as HTMLInputElement;
    const button = page.getByRole('button', { name: 'Next step', exact: true }).element();
    timeline.focus();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(scene.shadowRoot?.activeElement).toBe(button);
    await userEvent.keyboard(' ');
    await expect.element(page.getByRole('img', { name: descriptor.name })).toBeVisible();
    expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(card.say[1]);
    await expect
      .element(page.getByRole('button', { name: 'Step 2', exact: true }))
      .toHaveAttribute('aria-current', 'step');
    expect(scene.shadowRoot?.activeElement).toBe(button);
    expect(getComputedStyle(button).outlineStyle).toBe('solid');
    expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
    expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    await holdFrame(scene, stepEnd(schedule, 1));
    await expectAccessible(scope);
  });
}
