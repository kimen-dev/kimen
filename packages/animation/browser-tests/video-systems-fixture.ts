import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import type { SceneSpec } from '../src/contracts/scene-definition.js';
import { caption, changed } from './fixture.js';

export interface VideoScene extends HTMLElement {
  autoplay: boolean;
  loop: boolean;
  locale?: string;
  motion: 'auto' | 'full' | 'reduced';
  spec?: string;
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
  geometry: { selector: string; count: number; time?: number };
  invalidData: unknown;
  paths: readonly string[];
  part: {
    id: string;
    neighbor: string;
    token: string;
    property: 'fill' | 'stroke';
    time?: number;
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
): Promise<VideoScene> {
  const scene = document.createElement(`ki-scene-${spec.type}`) as VideoScene;
  scene.autoplay = false;
  scene.loop = false;
  scene.locale = 'en';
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

function readFrame(svg: SVGSVGElement): string {
  // The host and the scene's controls live outside this SVG.
  return svg.innerHTML;
}

export function runVideoSceneContract(config: ScenesCase): void {
  const { input, name, define, starts, ends, title, part } = config;

  async function mount(motion: VideoScene['motion'] = 'full') {
    define();
    const host = document.createElement('section');
    document.body.append(host);
    const styles = paintStyles(base);
    const scene = await mountVideoScene(input, host, motion);
    const remove = () => {
      host.remove();
      styles.remove();
    };
    return { scene, remove, styles };
  }

  it(title.playback, async () => {
    const { scene, remove } = await mount();
    try {
      const timeline = scene.shadowRoot?.querySelector('input');
      expect(timeline?.valueAsNumber).toBe(0);
      scene.style.setProperty('--ki-scene-tempo', '0.25');
      scene.style.setProperty('--ki-scene-hold', '0');
      const visited = [caption(scene)];
      const svg = stageSvg(scene);
      const frames = new Set([readFrame(svg)]);
      scene.addEventListener('ki-step', () => {
        visited.push(caption(scene));
        frames.add(readFrame(svg));
      });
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
      expect(visited).toEqual(input.say);
      expect(frames.size).toBeGreaterThan(1);
      expect(timeline?.valueAsNumber).toBe(ends.at(-1));
    } finally {
      remove();
    }
  }, 8_000);

  it(title.geometry, async () => {
    const { scene, remove } = await mount();
    try {
      await scene.seek(config.geometry.time ?? ends.at(-1) ?? 0);
      const svg = stageSvg(scene);
      const frame = svg.getBoundingClientRect();
      const drawings = [...svg.querySelectorAll(config.geometry.selector)];
      expect(drawings).toHaveLength(config.geometry.count);
      for (const drawing of drawings) {
        const bounds = drawing.getBoundingClientRect();
        expect(bounds.width).toBeGreaterThan(0);
        expect(bounds.height).toBeGreaterThan(0);
        expect(bounds.left).toBeGreaterThanOrEqual(frame.left);
        expect(bounds.top).toBeGreaterThanOrEqual(frame.top);
        expect(bounds.right).toBeLessThanOrEqual(frame.right);
        expect(bounds.bottom).toBeLessThanOrEqual(frame.bottom);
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
      }
    } finally {
      full.remove();
      remove();
    }
  });

  it(`${title.keyboard} · ${title.accessible}`, async () => {
    const { scene, remove } = await mount();
    try {
      const next = Array.from(scene.shadowRoot?.querySelectorAll('button') ?? []).find(
        (button) => button.textContent === 'Next step',
      );
      const range = scene.shadowRoot?.querySelector('input');
      if (!next || !range) throw new Error('Missing playback controls');
      range.focus();
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(scene.shadowRoot?.activeElement).toBe(next);
      await userEvent.keyboard(' ');
      await expect.element(page.getByRole('img', { name })).toBeVisible();
      expect(caption(scene)).toBe(input.say[1]);
      expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(
        input.say[1],
      );
      expect(scene.shadowRoot?.querySelector('[aria-current="step"]')?.textContent).toBe('Step 2');
      expect(scene.shadowRoot?.activeElement).toBe(next);
      expect(getComputedStyle(next).outlineStyle).toBe('solid');
    } finally {
      remove();
    }
  });

  it(title.theme, async () => {
    const { scene, remove, styles } = await mount();
    try {
      await scene.seek(part.time ?? ends.at(-2) ?? 0);
      const svg = stageSvg(scene);
      const drawing = (id: string) => {
        const owner = svg.querySelector(`[part="${id}"]`);
        if (!owner) throw new Error(`Missing themed part ${id}`);
        return owner.querySelector('text, rect, path, circle') ?? owner;
      };
      const target = drawing(part.id);
      const neighbor = drawing(part.neighbor);
      const original = getComputedStyle(target)[part.property];
      const unaffected = getComputedStyle(neighbor)[part.property];
      styles.textContent += `\nki-scene-${input.type}::part(${part.id}) { ${part.token}: rgb(20, 40, 60); }`;
      expect(getComputedStyle(target)[part.property]).toBe('rgb(20, 40, 60)');
      expect(getComputedStyle(target)[part.property]).not.toBe(original);
      expect(getComputedStyle(neighbor)[part.property]).toBe(unaffected);
    } finally {
      remove();
    }
  });
}
