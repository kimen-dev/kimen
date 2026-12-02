import { stageCss } from 'kimen:animation-css';

import { Stage, type Step } from '../../../../animation/dist/index.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only input to the isolated renderer.
import { stepEnd } from '../../../../animation/src/contracts/step-end.js';
import { sceneContrastLimit } from '../../../../animation/src/player/scene-contrast.js';
import { sceneEase, textMeasurer } from '../../../../animation/src/player/scene-theme.js';

import { decodePng } from './bitmap.js';
import { type Command, readBuild, tokenReference } from './custom-commands.js';
import { loadThemeFonts } from './fonts.js';

const namespace = 'http://www.w3.org/2000/svg';
const paintAttribute =
  /^(?:fill|stroke|color|stop-color|flood-color|lighting-color|stroke-width|font-family|font-style)$/u;
const styledProperty =
  /^(?:color|fill|stroke(?:-?width)?|font(?:-?(?:family|style|size|weight))?|radius|rx|ry|border-?radius|size|weight)$/iu;
const identifier = /^[a-zA-Z_$][\w$]*$/u;
const literalColor = /^#[\da-f]{3,8}$|^(?:rgb[a]?|hsl[a]?|oklch|oklab|lch|lab|hwb|color)\(/iu;

function sourceErrors(source: string): string[] {
  const tokens = [
    ...source.matchAll(
      /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|[a-zA-Z_$][\w$]*|[^\s]/gu,
    ),
  ]
    .map(([value]) => value)
    .filter((value) => !value.startsWith('//') && !value.startsWith('/*'));
  const quoted = (token: string) => token.length > 1 && /^["'`]/u.test(token);
  const unwrap = (token: string) => (quoted(token) ? token.slice(1, -1) : token);
  for (const [index, raw] of tokens.entries()) {
    if (quoted(raw) && literalColor.test(unwrap(raw))) {
      return ['Use a --ki-scene-* colour token in the scene source.'];
    }
    const operator = tokens[index + 1];
    const value = tokens[index + 2] ?? '';
    if (!styledProperty.test(unwrap(raw)) || (operator !== ':' && operator !== '=')) continue;
    if (quoted(value) ? tokenReference.test(unwrap(value)) : identifier.test(value)) continue;
    return ['Use --ki-scene-* tokens for authored colour, font, radius and stroke.'];
  }
  return [];
}

function stageFrame(commands: readonly Command[], duration: number, steps: readonly Step[]) {
  const style = document.createElement('style');
  style.textContent = `${stageCss}
    .stage[data-validation-paint] {
      background: none;
      border-color: transparent;
    }`;
  const host = document.createElement('main');
  const root = host.attachShadow({ mode: 'closed' });
  root.append(style);
  document.body.append(host);
  const svg = document.createElementNS(namespace, 'svg');
  svg.classList.add('stage');
  svg.style.fontFamily = 'var(--ki-scene-font-body)';
  root.append(svg);
  const css = getComputedStyle(svg);
  const token = (name: string) => css.getPropertyValue(`--ki-scene-${name}`).trim();
  const number = (name: string, fallback: number) => Number.parseFloat(token(name)) || fallback;
  const tokenNumber = (value: unknown, names: readonly string[]): number => {
    const name = typeof value === 'string' ? tokenReference.exec(value)?.[1] : undefined;
    if (!name || !names.includes(name.slice('--ki-scene-'.length)))
      throw new Error(`Use a --ki-scene-* token for ${names.join(' / ')}.`);
    const raw = css.getPropertyValue(name);
    const unit = raw.trim().endsWith('rem')
      ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
      : 1;
    const parsed = Number.parseFloat(raw) * unit;
    if (!Number.isFinite(parsed)) throw new Error(`The scene token ${name} has no numeric value.`);
    return parsed;
  };
  const radius = token('radius');
  const radiusScale =
    (radius.endsWith('rem')
      ? Number.parseFloat(radius) *
        Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
      : Number.parseFloat(radius)) / 10 || 1;
  const adaptPart = (method: string, values: unknown[]) => {
    const input = values[0];
    if (!input || typeof input !== 'object' || Array.isArray(input)) return values;
    const options = { ...input } as Record<string, unknown>;
    if (options['radius'] !== undefined)
      options['radius'] =
        tokenNumber(options['radius'], ['radius']) / (method === 'dot' ? 1 : radiusScale);
    if (method === 'text' || method === 'callout' || method === 'num') {
      options['size'] =
        options['size'] === undefined
          ? number('label-size', 16)
          : tokenNumber(options['size'], ['label-size', 'detail-size']);
      options['weight'] =
        options['weight'] === undefined
          ? number('label-weight', 600)
          : tokenNumber(options['weight'], ['label-weight', 'note-weight']);
    } else if (options['weight'] !== undefined) {
      options['weight'] = tokenNumber(options['weight'], ['stroke-connector']);
    }
    return [options, ...values.slice(1)];
  };
  const stage = new Stage(
    svg,
    {
      schedule: () => ({ duration, steps }),
      build(actual) {
        function draw(commands: readonly Command[]) {
          for (const [name, args] of commands) {
            if (name === 'onHud') {
              actual.onHud(() => {
                draw(args[0] as Command[]);
              });
              continue;
            }
            const method = Reflect.get(actual, name) as (...args: unknown[]) => unknown;
            if (name === 'morph') {
              const geometry = { ...(args[2] as Record<string, unknown>) };
              for (const axis of ['rx', 'ry']) {
                if (geometry[axis] !== undefined)
                  geometry[axis] = tokenNumber(geometry[axis], ['radius']);
              }
              method.apply(actual, [args[0], args[1], geometry, ...args.slice(3)]);
            } else {
              method.apply(actual, adaptPart(name, args));
            }
          }
        }
        draw(commands);
      },
    },
    undefined,
    {
      locale: 'en',
      direction: 'ltr',
      fontScale: number('font-scale', 1),
      radiusScale,
      rise: number('rise', 8),
      dim: number('dim', 0.72),
      contrastLimit: sceneContrastLimit(svg),
      labelSize: number('label-size', 16),
      detailSize: number('detail-size', 13),
      labelWeight: number('label-weight', 600),
      noteWeight: number('note-weight', 450),
      ease: sceneEase(token('easing')),
      measureText: textMeasurer(svg, 'ltr'),
    },
  );
  return { stage, svg };
}

function visible(element: Element, stage: SVGSVGElement): boolean {
  for (let node: Element | null = element; node && node !== stage; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (
      style.display === 'none' ||
      style.visibility !== 'visible' ||
      Number(style.opacity) <= 0.01 ||
      node.closest('defs')
    )
      return false;
  }
  return true;
}

function checkFrame(svg: SVGSVGElement, label: string, errors: Set<string>) {
  const accents = new Set<Element>();
  const bounds = svg.getBoundingClientRect();
  for (const element of svg.querySelectorAll<SVGElement>('*')) {
    if (
      element.attributes.length > 30 ||
      /^\s*(?:script|style|foreignObject|image|use|a)$/iu.test(element.localName)
    )
      errors.add(`${label}: use the scene primitives for stage graphics.`);
    const paints = [
      ...Array.from(element.attributes).map(({ name, value }) => [name, value]),
      ...Array.from(element.style).map((name) => [name, element.style.getPropertyValue(name)]),
    ];
    const isVisible = visible(element, svg);
    for (const [name, value] of paints) {
      if (!name || !value || !paintAttribute.test(name) || value === 'none') continue;
      const literal = value
        .replace(/var\(--(?:ki-scene|_scene)-[\w-]+\)/gu, '')
        .replace(/(?:color-mix|in srgb|calc|[\d.]+\s*[%*]|[\s,+*()])/gu, '');
      if (literal || !value.includes('var('))
        errors.add(`${label}: ${name} must use a scene token.`);
      if (isVisible && /var\(--(?:ki-scene|_scene)-accent(?:-|\))/u.test(value))
        accents.add(element.closest('[part]') ?? element);
    }
    if (!isVisible || element.localName !== 'text' || !element.textContent.trim()) continue;
    const rect = element.getBoundingClientRect();
    if (
      rect.left < bounds.left - 0.5 ||
      rect.right > bounds.right + 0.5 ||
      rect.top < bounds.top - 0.5 ||
      rect.bottom > bounds.bottom + 0.5
    )
      errors.add(`${label}: text extends outside the stage.`);
  }
  if (accents.size > 1) errors.add(`${label}: a step may show only one accent target.`);
}

async function authorBuild(url: string) {
  const worker = new Worker(url, { type: 'module' });
  const { port1, port2 } = new MessageChannel();
  try {
    const message = await new Promise<unknown>((resolve, reject) => {
      worker.addEventListener(
        'error',
        (event) => {
          reject(
            new Error(event.message || 'The isolated scene authoring worker could not start.'),
          );
        },
        { once: true },
      );
      port1.onmessage = ({ data }: MessageEvent<unknown>) => {
        resolve(data);
      };
      worker.postMessage(null, [port2]);
    });
    return readBuild(message);
  } finally {
    worker.terminate();
    port1.close();
  }
}

let drawHeld: ((step: number) => string) | undefined;

async function hasVisiblePaint(png: string, surface: string): Promise<boolean> {
  const image = await decodePng(png);
  try {
    const { width, height } = image;
    const context = new OffscreenCanvas(width, height).getContext('2d', {
      willReadFrequently: true,
    });
    if (!context) throw new Error('The browser could not inspect the custom-scene paint.');
    context.fillStyle = surface;
    context.fillRect(0, 0, width, height);
    const [blank] = new Uint32Array(context.getImageData(0, 0, 1, 1).data.buffer);
    context.drawImage(image, 0, 0);
    return new Uint32Array(context.getImageData(0, 0, width, height).data.buffer).some(
      (pixel) => pixel !== blank,
    );
  } finally {
    image.close();
  }
}

async function validate(
  source: string,
  url: string,
): Promise<{ errors: string[]; heldSteps: number[] }> {
  const heldSteps: number[] = [];
  const errors = new Set(sourceErrors(source));
  if (errors.size) return { errors: [...errors], heldSteps };
  try {
    const { commands, duration, steps } = await authorBuild(url);
    const { stage, svg } = stageFrame(commands, duration, steps);
    const ends = steps.map((_, index) => stepEnd({ duration, steps }, index));
    drawHeld = (step) => {
      svg.removeAttribute('data-validation-paint');
      stage.render(ends[step] ?? duration);
      const surface = getComputedStyle(svg).backgroundColor;
      // Capture the clipped SVG graphics with the stage's geometry and without its
      // decoration. The pixel check composites them over the resolved theme surface.
      svg.setAttribute('data-validation-paint', '');
      document.documentElement.style.background = 'none';
      document.body.style.background = 'none';
      return surface;
    };
    for (const [index, [start]] of steps.entries()) {
      const end = ends[index] ?? duration;
      const label = `Step ${String(index + 1)}`;
      try {
        for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
          stage.render(start + (end - start) * fraction);
          checkFrame(svg, label, errors);
        }
        const held = svg.innerHTML;
        stage.render(start);
        stage.render(end);
        if (held !== svg.innerHTML) errors.add(`${label}: its step end changes when revisited.`);
        heldSteps.push(index);
      } catch (error) {
        errors.add(
          `${label}: could not render: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    errors.add(
      /fetch|load dynamically imported module/iu.test(message)
        ? 'External network access was blocked. Use one self-contained scene module.'
        : message,
    );
  }
  return {
    heldSteps,
    errors: [...errors].slice(0, 30).map((error) => error.slice(0, 512)),
  };
}

export const customValidator = {
  prepare: loadThemeFonts,
  validate,
  heldPaintSurface(step: number): string {
    if (!drawHeld) throw new Error('No custom scene is ready to render.');
    return drawHeld(step);
  },
  hasVisiblePaint,
};
Object.assign(globalThis, { kimenCustomValidator: customValidator });
