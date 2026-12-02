import { pathMetrics } from './path-metrics.js';
import type { StoryboardMeasure } from './text-measurer.js';

interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}
const cssName = (name: string) => name.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);
const namespace = 'http://www.w3.org/2000/svg';
const paintAttributes = new Set([
  'color',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-dashoffset',
  'rx',
  'ry',
  'font-family',
  'stop-color',
  'flood-color',
]);
const referenceAttributes = new Set([
  'clip-path',
  'marker-start',
  'marker-mid',
  'marker-end',
  'mask',
  'href',
]);

function fontRole(value: string | null | undefined): 'display' | 'mono' | undefined {
  const role = /^var\(--ki-scene-font-(display|mono)[,)]/u.exec(value ?? '')?.[1];
  return role === 'display' || role === 'mono' ? role : undefined;
}

// Stage emits plain lengths, emphasis sums and scaled lengths.
const length = '\\d+(?:\\.\\d+)?(?:px|rem)?';
const widthWithUnit = `(${length})`;
const numeric = '[-+\\d.e]+';
const factor = `(${numeric})`;
const strokeAddition = new RegExp(
  `^calc\\(${widthWithUnit} \\+ ${factor} \\* ${widthWithUnit}\\)$`,
  'u',
);
const strokeProduct = new RegExp(
  `^calc\\((${length}|${numeric}) \\* (${length}|${numeric})(?: / ${factor})?\\)$`,
  'u',
);
const strokeLength = new RegExp(`^${widthWithUnit}$`, 'u');

function strokeWidth(value: string): string {
  const pixels = (input: string) => Number.parseFloat(input) * (input.endsWith('rem') ? 16 : 1);
  const sum = strokeAddition.exec(value);
  const scaled = strokeProduct.exec(value);
  let width = Number.NaN;
  if (sum) width = pixels(sum[1] ?? '') + Number(sum[2]) * pixels(sum[3] ?? '');
  else if (scaled) {
    width = (pixels(scaled[1] ?? '') * pixels(scaled[2] ?? '')) / Number(scaled[3] ?? '1');
  } else if (strokeLength.test(value)) width = pixels(value);
  if (!Number.isFinite(width)) throw new Error(`Unsupported storyboard stroke width "${value}".`);
  return String(Number(width.toFixed(12)));
}

const xmlEntities: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

function xml(value: string): string {
  return value.replace(
    // eslint-disable-next-line no-control-regex -- Replace characters XML 1.0 cannot represent.
    /[&<>"\x00-\x08\x0B\x0C\x0E-\x1F\uD800-\uDFFF\uFFFE\uFFFF]/gu,
    (character) => xmlEntities[character] ?? '\ufffd',
  );
}

function enclosing(points: readonly (readonly [number, number])[]): Bounds {
  if (!points.length) return { x: 0, y: 0, width: 0, height: 0 };
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

// Implements the SVG operations used by Stage. Only the trusted scene builder
// can create nodes. Scene data reaches the serializer as escaped text.
class SvgElement {
  readonly #attributes = new Map<string, string>();
  readonly style: Record<string, string> = {};
  readonly #children: (SvgElement | string)[] = [];
  readonly isConnected = true;
  #parent: SvgElement | undefined;
  #path?: { data: string; metrics: ReturnType<typeof pathMetrics> };
  readonly ownerDocument = {
    createElementNS: (uri: string, name: string) => {
      if (uri !== namespace) throw new Error('Expected the SVG namespace.');
      return new SvgElement(name, this.measure);
    },
  };

  constructor(
    readonly localName: string,
    private readonly measure: StoryboardMeasure,
  ) {
    Object.defineProperty(this.style, 'setProperty', {
      value: (name: string, value: string) => {
        this.style[name] = value;
      },
    });
  }

  append(...children: (SvgElement | string)[]): void {
    for (const child of children) {
      if (typeof child !== 'string') child.#parent = this;
      this.#children.push(child);
    }
  }

  prependBackground(background: SvgElement): void {
    if (this.#children[0] !== background) this.#children.unshift(background);
  }

  remove(): void {
    const siblings = this.#parent ? this.#parent.#children : undefined;
    const index = siblings?.indexOf(this) ?? -1;
    if (index >= 0) siblings?.splice(index, 1);
    this.#parent = undefined;
  }

  replaceChildren(): void {
    this.#children.length = 0;
  }

  setAttribute(name: string, value: string): void {
    this.#attributes.set(name, value);
  }

  getAttribute(name: string): string | null {
    return this.#attributes.get(name) ?? null;
  }

  removeAttribute(name: string): void {
    this.#attributes.delete(name);
  }

  set textContent(value: string) {
    this.replaceChildren();
    this.append(value);
  }

  get textContent(): string {
    return this.#children
      .map((child) => (typeof child === 'string' ? child : child.textContent))
      .join('');
  }

  #number(name: string): number {
    return Number(this.getAttribute(name));
  }

  #textMetrics(value: string) {
    const role = fontRole(this.style['fontFamily'] ?? this.getAttribute('font-family'));
    return this.measure(value, this.#number('font-size'), this.#number('font-weight') || 400, role);
  }

  getComputedTextLength(): number {
    return this.#textMetrics(this.textContent).width;
  }

  #pathMetrics() {
    const data = this.getAttribute('d') ?? '';
    if (this.#path?.data !== data) this.#path = { data, metrics: pathMetrics(data) };
    return this.#path.metrics;
  }

  getTotalLength(): number {
    return this.#pathMetrics().segments.reduce((total, [, , length]) => total + length, 0);
  }

  getPointAtLength(distance: number): { x: number; y: number } {
    const { start, segments } = this.#pathMetrics();
    for (const [from, to, length] of segments) {
      if (distance <= length && length > 0) {
        const fraction = Math.max(0, distance) / length;
        return {
          x: from[0] + (to[0] - from[0]) * fraction,
          y: from[1] + (to[1] - from[1]) * fraction,
        };
      }
      distance -= length;
    }
    const [x, y] = segments.at(-1)?.[1] ?? start;
    return { x, y };
  }

  getBBox(): Bounds {
    switch (this.localName) {
      case 'rect':
        return {
          x: this.#number('x'),
          y: this.#number('y'),
          width: this.#number('width'),
          height: this.#number('height'),
        };
      case 'circle':
      case 'ellipse': {
        const rx = this.#number('r') || this.#number('rx');
        const ry = this.#number('r') || this.#number('ry');
        return {
          x: this.#number('cx') - rx,
          y: this.#number('cy') - ry,
          width: 2 * rx,
          height: 2 * ry,
        };
      }
      case 'text':
      case 'tspan': {
        const row = this.localName === 'tspan' ? (this.#parent ?? this) : this;
        const { width, ascent, descent } = row.#textMetrics(this.textContent);
        const rowWidth = row.getComputedTextLength();
        const prefix = row.#children
          .slice(0, row.#children.indexOf(this))
          .map((child) => (typeof child === 'string' ? child : child.textContent))
          .join('');
        const left = this === row ? 0 : row.#textMetrics(prefix).width;
        const rtl = row.getAttribute('direction') === 'rtl';
        const offset = rtl ? rowWidth - left - width : left;
        const anchor = row.getAttribute('text-anchor');
        const origin =
          anchor === 'middle' ? rowWidth / 2 : (anchor === 'end') !== rtl ? rowWidth : 0;
        return {
          x: row.#number('x') + row.#number('dx') - origin + offset,
          y: row.#number('y') - ascent,
          width,
          height: ascent + descent,
        };
      }
      case 'path':
        return enclosing(this.#pathMetrics().segments.flatMap(([from, to]) => [from, to]));
      case 'polygon': {
        const coordinates = (this.getAttribute('points') ?? '').trim().split(/[ ,]+/u).map(Number);
        return enclosing(
          coordinates.flatMap((x, index) =>
            index % 2 === 0 ? [[x, coordinates[index + 1] ?? 0] as const] : [],
          ),
        );
      }
      default:
        return enclosing(
          this.#children.flatMap((child) => {
            if (
              typeof child === 'string' ||
              child.localName === 'title' ||
              child.localName === 'defs'
            )
              return [];
            const { x, y, width, height } = child.getBBox();
            return [[x, y] as const, [x + width, y + height] as const];
          }),
        );
    }
  }

  serialize(paint: (name: string, value: string) => string): string {
    const resolved = (name: string, value: string) => {
      // Stabilize only generated references, preserving the user's literal text.
      const stable =
        name === 'id' || referenceAttributes.has(name)
          ? value.replace(/kimen-scene-\d+-/gu, 'kimen-storyboard-')
          : value;
      const source = paintAttributes.has(name) ? paint(name, stable) : stable;
      const valueXml = xml(source).replace(
        /[\t\n\r]/gu,
        (character) => `&#${String(character.charCodeAt(0))};`,
      );
      return ` ${name}="${valueXml}"`;
    };
    const attributes = new Map(this.#attributes);
    for (const [name, value] of Object.entries(this.style)) attributes.set(cssName(name), value);
    const attrs = [...attributes].map(([key, value]) => resolved(key, value)).join('');
    const content = this.#children
      .map((child) =>
        typeof child === 'string' ? xml(child.replaceAll('\0', '')) : child.serialize(paint),
      )
      .join('');
    return `<${this.localName}${attrs}>${content}</${this.localName}>`;
  }
}

export function standaloneSvg(
  say: string,
  theme: Readonly<Record<string, string>>,
  measure: StoryboardMeasure,
  size: { width?: number; height?: number } = {},
): { element: SVGSVGElement; serialize(): string } {
  const svg = new SvgElement('svg', measure);
  svg.setAttribute('xmlns', namespace);
  svg.setAttribute('role', 'img');
  svg.setAttribute('width', String(size.width ?? 640));
  svg.setAttribute('height', String(size.height ?? 360));
  svg.setAttribute('aria-label', say);
  const background = new SvgElement('rect', measure);
  background.setAttribute('width', '640');
  background.setAttribute('height', '360');
  background.setAttribute('fill', theme['surface'] ?? '');
  return {
    // All Stage DOM calls are implemented by SvgElement above.
    element: svg as unknown as SVGSVGElement,
    serialize() {
      svg.setAttribute('font-family', theme['font-body'] ?? '');
      svg.setAttribute('color', theme['surface'] ?? '');
      // The stage owns its children and clears them during construction.
      svg.prependBackground(background);
      const token = (key: string) => {
        const value = theme[key];
        if (value === undefined) throw new Error(`Missing storyboard token "${key}".`);
        return value;
      };
      return svg.serialize((name, value) => {
        const font = name === 'font-family' ? fontRole(value) : undefined;
        if (font) return token(`font-${font}`);
        const resolved = value.replace(
          /var\(--(?:_scene|ki-scene)-([\w-]+)(?:, (?:[^()]+|var\(--ki-[\w-]+\)))?\)/gu,
          (_, key: string) => token(key),
        );
        return name === 'stroke-width' ||
          ((name === 'rx' || name === 'ry') && resolved.startsWith('calc('))
          ? strokeWidth(resolved)
          : resolved;
      });
    },
  };
}
