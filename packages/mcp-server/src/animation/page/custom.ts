import { stageCss } from 'kimen:animation-css';

import { Stage, type Schedule, type Step } from '../../../../animation/dist/index.js';
import { sceneContrastLimit } from '../../../../animation/src/player/scene-contrast.js';
import { sceneEase, textMeasurer } from '../../../../animation/src/player/scene-theme.js';

import { loadThemeFonts } from './fonts.js';

const namespace = 'http://www.w3.org/2000/svg';
const allowed = new Set([
  'box',
  'text',
  'wordBounds',
  'numberLabel',
  'line',
  'path',
  'token',
  'dot',
  'shape',
  'rect',
  'diamond',
  'person',
  'num',
  'callout',
  'cursor',
  'onHud',
  'appear',
  'exit',
  'fade',
  'draw',
  'undraw',
  'highlight',
  'unhl',
  'move',
  'moveEach',
  'resize',
  'place',
  'travel',
  'grow',
  'write',
  'reveal',
  'unreveal',
  'focus',
  'unfocus',
  'wiggle',
  'flash',
  'good',
  'ungood',
  'bad',
  'unbad',
  'morph',
  'count',
  'glide',
  'click',
  'point',
  'unpoint',
  'flip',
  'circumscribe',
  'strike',
  'stream',
  'camera',
  'follow',
  'loop',
  'highlightWord',
  'underlineWord',
  'circumscribeWord',
]);
const tokenReference = /^var\((--ki-scene-[\w-]+)\)$/u;
const paintAttribute =
  /^(?:fill|stroke|color|stop-color|flood-color|lighting-color|stroke-width|font-family|font-style)$/u;
const styledProperty =
  /^(?:color|fill|stroke(?:-?width)?|font(?:-?(?:family|style|size|weight))?|radius|border-?radius|size|weight)$/iu;
const identifier = /^[a-zA-Z_$][\w$]*$/u;
const literalColor = /^#[\da-f]{3,8}$|^(?:rgb[a]?|hsl[a]?|oklch|oklab|lch|lab|hwb|color)\(/iu;

const violations = new Set<string>();
document.addEventListener('securitypolicyviolation', () => {
  violations.add('External resource access was blocked by the offline scene policy.');
});

// This script runs in the sandboxed document before the candidate module.
for (const name of ['RTCPeerConnection', 'webkitRTCPeerConnection', 'WebTransport']) {
  Object.defineProperty(globalThis, name, {
    value: undefined,
    configurable: false,
    writable: false,
  });
}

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

type CustomBuild = (stage: Stage, data: unknown, schedule: Schedule) => unknown;

function scheduleOf(value: unknown): {
  duration: number;
  steps: readonly Step[];
  build: CustomBuild;
} {
  if (typeof value !== 'object' || value === null)
    throw new Error('defineScene needs a scene object.');
  const { id, dur, steps, build } = value as Record<string, unknown> & {
    id?: unknown;
    dur?: unknown;
    steps?: unknown;
    build?: unknown;
  };
  if (typeof id !== 'string' || !/^[a-z][a-z\d-]*\/[a-z][a-z\d-]*$/u.test(id))
    throw new Error('Use a namespaced scene id such as "acme/checkout".');
  if (typeof dur !== 'number' || !Number.isFinite(dur) || dur <= 0 || dur > 60)
    throw new Error('The scene dur must be positive and at most 60 seconds.');
  if (!Array.isArray(steps) || steps.length === 0 || steps.length > 30)
    throw new Error('Supply 1 to 30 ordered [start, say] steps.');
  let previous = -1;
  const cues = (steps as unknown[]).map((step, index): Step => {
    if (!Array.isArray(step) || step.length !== 2)
      throw new Error(`Step ${String(index + 1)} needs one [start, say] pair.`);
    const [start, say] = step as unknown[];
    if (
      typeof start !== 'number' ||
      !Number.isFinite(start) ||
      start < 0 ||
      start >= dur ||
      start - previous < 0.001 ||
      (index === 0 && start !== 0)
    )
      throw new Error('Steps must start at zero and increase within the scene duration.');
    if (typeof say !== 'string' || !say.trim() || Array.from(say).length > 280)
      throw new Error(`Step ${String(index + 1)} needs one say line of up to 280 characters.`);
    previous = start;
    return [start, say];
  });
  if (typeof build !== 'function') throw new Error('Supply a synchronous build(stage) function.');
  return { duration: dur, steps: cues, build: build as CustomBuild };
}

function stageFrame(build: CustomBuild, duration: number, steps: readonly Step[]) {
  const style = document.createElement('style');
  style.textContent = stageCss;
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
    if (!input || typeof input !== 'object') return values;
    const options = { ...input } as Record<string, unknown>;
    if (
      Object.keys(options).some((key) =>
        /^(?:color|fill|stroke|strokeWidth|font\w*|style|borderRadius)$/iu.test(key),
      )
    )
      throw new Error('Use the primitive’s scene tokens for colour, font, radius and stroke.');
    if (options['radius'] !== undefined)
      options['radius'] = tokenNumber(options['radius'], ['radius']) / radiusScale;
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
      build(actual, data, timing) {
        let calls = 0;
        const facade: Stage = new Proxy(Object.create(null) as Stage, {
          get(_object, key) {
            if (typeof key !== 'string' || !allowed.has(key))
              throw new Error('Build custom scenes with the documented scene primitives.');
            const method = Reflect.get(actual, key) as (...args: unknown[]) => unknown;
            return (...args: unknown[]) => {
              if (++calls > 1024)
                throw new Error('Use at most 1024 primitive calls in a custom scene.');
              const result = method.apply(actual, adaptPart(key, args));
              return result === actual ? facade : result;
            };
          },
        });
        const result: unknown = build(facade, data, timing);
        if (result && typeof result === 'object' && 'then' in result)
          throw new Error('build(stage) must complete synchronously.');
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

function checkFrame(svg: SVGSVGElement, label: string, held: boolean, errors: Set<string>) {
  const accents = new Set<Element>();
  const bounds = svg.getBoundingClientRect();
  let information = false;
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
    if (
      !isVisible ||
      !/^(?:text|rect|circle|ellipse|line|path|polygon|polyline)$/u.test(element.localName)
    )
      continue;
    const rect = element.getBoundingClientRect();
    const computed = getComputedStyle(element);
    if (
      (rect.width > 0 || rect.height > 0) &&
      (computed.fill !== 'none' || computed.stroke !== 'none')
    )
      information = true;
    if (
      element.localName === 'text' &&
      element.textContent.trim() &&
      (rect.left < bounds.left - 0.5 ||
        rect.right > bounds.right + 0.5 ||
        rect.top < bounds.top - 0.5 ||
        rect.bottom > bounds.bottom + 0.5)
    )
      errors.add(`${label}: text extends outside the stage.`);
  }
  if (accents.size > 1) errors.add(`${label}: a step may show only one accent target.`);
  if (held && !information)
    errors.add(`${label}: the reduced-motion step end contains no visible information.`);
}

async function validate(source: string, url: string): Promise<{ ok: boolean; errors: string[] }> {
  const errors = new Set(sourceErrors(source));
  if (errors.size) return { ok: false, errors: [...errors] };
  let supplied: unknown;
  let registrations = 0;
  Object.defineProperty(globalThis, 'defineScene', {
    configurable: false,
    value(scene: unknown) {
      registrations += 1;
      supplied = scene;
      return scene;
    },
  });
  try {
    await loadThemeFonts();
    await import(url);
    if (registrations !== 1) throw new Error('Call defineScene exactly once in the module.');
    const { build, duration, steps } = scheduleOf(supplied);
    const { stage, svg } = stageFrame(build, duration, steps);
    for (const [index, [start]] of steps.entries()) {
      const next = steps[index + 1]?.[0];
      const end = next === undefined ? duration : Math.max(start, next - 0.001);
      const label = `Step ${String(index + 1)}`;
      try {
        for (const [sample, fraction] of [0, 0.25, 0.5, 0.75, 1].entries()) {
          stage.render(start + (end - start) * fraction);
          checkFrame(svg, label, sample === 4, errors);
        }
        const held = svg.innerHTML;
        stage.render(start);
        stage.render(end);
        if (held !== svg.innerHTML) errors.add(`${label}: its step end changes when revisited.`);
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
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  for (const violation of violations) errors.add(violation);
  return {
    ok: errors.size === 0,
    errors: [...errors].slice(0, 30).map((error) => error.slice(0, 512)),
  };
}

export const customValidator = { validate };
Object.assign(globalThis, { kimenCustomValidator: customValidator });
