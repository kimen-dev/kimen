import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture.
import { expectAccessible } from '../../elements/browser-tests/axe.js';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import type { SceneSpec } from '../src/contracts/scene-definition.js';
import { caption, changed } from './fixture.js';
import { type SceneBox, type SceneEdges, sceneEdges } from './video-systems-observations.js';

export interface VideoScene extends HTMLElement {
  autoplay: boolean;
  loop: boolean;
  locale?: string;
  motion: 'auto' | 'full' | 'reduced';
  spec?: string;
  pause(): Promise<void>;
  play(): Promise<void>;
  seek(seconds: number): Promise<void>;
}

interface ScenesCase {
  input: SceneSpec<unknown>;
  name: string;
  define: () => void;
  starts: readonly number[];
  ends: readonly number[];
  title: {
    playback: string;
    geometry: string;
    invalid: string;
    reduced: string;
    keyboard: string;
    accessible: string;
    theme: string;
  };
  geometry: {
    variants?: readonly { data: unknown; rtl?: boolean }[];
    check: (svg: SVGSVGElement, step: number, data: unknown) => void;
  };
  beat: (svg: SVGSVGElement) => unknown;
  beats: readonly unknown[];
  invalidData: unknown;
  paths: readonly string[];
  part: {
    id: string;
    neighbor: string;
    token: string;
    property: 'fill' | 'stroke';
    time?: number;
    neighborDrawing?: string;
  };
}

export function paintStyles(css: string): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = css;
  document.body.append(style);
  return style;
}

export async function mountVideoScene(
  spec: SceneSpec<unknown>,
  parent: HTMLElement = document.body,
  motion: VideoScene['motion'] = 'full',
  rtl = false,
): Promise<VideoScene> {
  const scene = document.createElement(`ki-scene-${spec.type}`) as VideoScene;
  scene.autoplay = false;
  scene.loop = false;
  scene.locale = rtl ? 'ar' : 'en';
  scene.dir = rtl ? 'rtl' : 'ltr';
  scene.motion = motion;
  scene.spec = JSON.stringify(spec);
  parent.append(scene);
  await changed(() => caption(scene) === spec.say[0]);
  return scene;
}

export function stageSvg(scene: HTMLElement): SVGSVGElement {
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing stage');
  return svg;
}

export function svgPart(svg: SVGSVGElement, id: string): SVGGraphicsElement {
  const found = svg.querySelector<SVGGraphicsElement>(`[part="${id}"]`);
  if (!found) throw new Error(`Missing SVG part ${id}`);
  return found;
}

export function textDrawing(svg: SVGSVGElement, id: string): SVGTextElement {
  const text = svgPart(svg, id).querySelector('text');
  if (!text) throw new Error(`Missing text in part ${id}`);
  return text;
}

export function expectInside(bounds: SceneBox, [left, top, right, bottom]: SceneEdges): void {
  expect(bounds.width).toBeGreaterThan(0);
  expect(bounds.height).toBeGreaterThan(0);
  const [actualLeft, actualTop, actualRight, actualBottom] = sceneEdges(bounds);
  expect(actualLeft).toBeGreaterThanOrEqual(left - 0.5);
  expect(actualTop).toBeGreaterThanOrEqual(top - 0.5);
  expect(actualRight).toBeLessThanOrEqual(right + 0.5);
  expect(actualBottom).toBeLessThanOrEqual(bottom + 0.5);
}

export function stageBounds(svg: SVGSVGElement): SceneEdges {
  return sceneEdges(svg.getBoundingClientRect());
}

export function clipRect(svg: SVGSVGElement, part: string): SVGRectElement {
  const id = /#([^")']+)/u.exec(getComputedStyle(svgPart(svg, part)).clipPath)?.[1];
  const rect = id && svg.getElementById(id)?.querySelector('rect');
  if (!rect) throw new Error(`Missing clip for ${part}`);
  return rect;
}

function readFrame(svg: SVGSVGElement): string {
  // The host and the scene's controls live outside this SVG.
  return svg.innerHTML;
}

export function runVideoSceneContract(config: ScenesCase): void {
  const { input, name, define, starts, ends, title, part } = config;

  async function mount(motion: VideoScene['motion'] = 'full') {
    define();
    const host = document.createElement('main');
    host.style.backgroundColor = 'var(--ki-surface-base)';
    document.body.append(host);
    const styles = paintStyles(base);
    const scene = await mountVideoScene(input, host, motion);
    const remove = () => {
      host.remove();
      styles.remove();
    };
    return { scene, host, remove, styles };
  }

  it(title.playback, async () => {
    const { scene, remove } = await mount('reduced');
    try {
      const timeline = page
        .getByRole('slider', { name: 'Timeline', exact: true })
        .element() as HTMLInputElement;
      expect(timeline.valueAsNumber).toBe(0);
      scene.style.setProperty('--ki-scene-tempo', '0.25');
      scene.style.setProperty('--ki-scene-hold', '0');
      const svg = stageSvg(scene);
      const sample = () => ({ say: caption(scene), beat: config.beat(svg) });
      const visited = [sample()];
      scene.addEventListener('ki-step', () => visited.push(sample()));
      const ended = new Promise<void>((complete) => {
        scene.addEventListener(
          'ki-end',
          () => {
            complete();
          },
          { once: true },
        );
      });
      await scene.play();
      await ended;
      expect(visited).toEqual(input.say.map((say, index) => ({ say, beat: config.beats[index] })));
      expect(timeline.valueAsNumber).toBe(ends.at(-1));
    } finally {
      remove();
    }
  }, 8_000);

  it(title.geometry, async () => {
    const { scene, remove } = await mount();
    try {
      const check = async (target: VideoScene, data: unknown) => {
        for (const [step, time] of ends.entries()) {
          await target.seek(time);
          config.geometry.check(stageSvg(target), step, data);
        }
      };
      await check(scene, input.data);
      for (const { data, rtl } of config.geometry.variants ?? []) {
        const variant = await mountVideoScene({ ...input, data }, document.body, 'full', rtl);
        try {
          await check(variant, data);
        } finally {
          variant.remove();
        }
      }
    } finally {
      remove();
    }
  });

  it(title.invalid, async () => {
    const { scene, remove } = await mount();
    try {
      scene.spec = JSON.stringify({
        type: input.type,
        data: config.invalidData,
        say: ['Only one'],
      });
      const alert = () => scene.shadowRoot?.querySelector('[role="alert"]');
      await changed(() => alert() !== null && alert() !== undefined);
      const diagnostics = Array.from(
        alert()?.querySelectorAll('li') ?? [],
        (item) => item.textContent,
      );
      expect(diagnostics).toHaveLength(config.paths.length);
      config.paths.forEach((path, index) => {
        expect(diagnostics[index]?.startsWith(`${path} `)).toBe(true);
      });
      expect(
        scene.shadowRoot?.querySelector('[part="stage"], [part="controls"], [part="caption"]'),
      ).toBeNull();
      scene.spec = JSON.stringify(input);
      await expect.element(page.getByRole('img', { name })).toBeVisible();
      expect(caption(scene)).toBe(input.say[0]);
    } finally {
      remove();
    }
  });

  it(title.reduced, async () => {
    const { scene, remove } = await mount('reduced');
    const full = await mount('full');
    try {
      for (const [index, time] of starts.entries()) {
        const end = ends[index] ?? time;
        await scene.seek(time);
        const first = readFrame(stageSvg(scene));
        await scene.seek((time + end) / 2);
        expect(readFrame(stageSvg(scene))).toBe(first);
        expect(caption(scene)).toBe(input.say[index]);
        await full.scene.seek(end);
        const actual = stageSvg(scene);
        const expected = stageSvg(full.scene);
        // Generated clip IDs differ between the two instances.
        const markup = (svg: SVGSVGElement) => readFrame(svg).replace(/kimen-scene-\d+/gu, 'scene');
        expect(markup(actual)).toBe(markup(expected));
        expect(config.beat(actual)).toEqual(config.beats[index]);
      }
    } finally {
      full.remove();
      remove();
    }
  });

  it(`${title.keyboard} · ${title.accessible}`, async () => {
    const { scene, host, remove } = await mount();
    try {
      const next = page.getByRole('button', { name: 'Next step', exact: true }).element();
      const range = page
        .getByRole('slider', { name: 'Timeline', exact: true })
        .element() as HTMLInputElement;

      range.focus();
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(scene.shadowRoot?.activeElement).toBe(next);
      await userEvent.keyboard(' ');
      await expect.element(page.getByRole('img', { name })).toBeVisible();
      expect(caption(scene)).toBe(input.say[1]);
      expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(
        input.say[1],
      );
      await expect
        .element(page.getByRole('button', { name: 'Step 2', exact: true }))
        .toHaveAttribute('aria-current', 'step');
      expect(scene.shadowRoot?.activeElement).toBe(next);
      expect(getComputedStyle(next).outlineStyle).toBe('solid');
      // The keyboard starts a cue. Seeking preserves its play intent, so
      // pause before auditing its held frame.
      await scene.pause();
      await scene.seek(ends[1] ?? 0);
      expect(config.beat(stageSvg(scene))).toEqual(config.beats[1]);
      await expectAccessible(host);
      expect(config.beat(stageSvg(scene))).toEqual(config.beats[1]);
    } finally {
      remove();
    }
  });

  it(title.theme, async () => {
    const { scene, remove, styles } = await mount();
    try {
      await scene.seek(part.time ?? ends.at(-2) ?? 0);
      const svg = stageSvg(scene);
      const drawing = (id: string, selector = 'text, rect, path, circle') => {
        const owner = svgPart(svg, id);
        return owner.querySelector(selector) ?? owner;
      };
      const target = drawing(part.id);
      const neighbor = drawing(part.neighbor, part.neighborDrawing);
      const original = getComputedStyle(target)[part.property];
      const unaffected = getComputedStyle(neighbor)[part.property];
      expect(unaffected).toMatch(/^rgba?\(/u);
      styles.textContent += `\nki-scene-${input.type}::part(${part.id}) { ${part.token}: rgb(20, 40, 60); }`;
      expect(getComputedStyle(target)[part.property]).toBe('rgb(20, 40, 60)');
      expect(getComputedStyle(target)[part.property]).not.toBe(original);
      expect(getComputedStyle(neighbor)[part.property]).toBe(unaffected);
    } finally {
      remove();
    }
  });
}
