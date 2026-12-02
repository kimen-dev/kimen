import { Stage, type SceneDefinition } from '../../src/engine/stage.js';

/** In-memory SVG output port for deterministic Node sampling of the real Stage writer. */
class Graphic {
  readonly attributes = new Map<string, string>();
  readonly style = {
    opacity: '',
    fill: '',
    strokeDashoffset: '',
    strokeOpacity: '',
    strokeDasharray: '',
    setProperty: () => undefined,
  };
  readonly children: Graphic[] = [];
  readonly ownerDocument = {
    createElementNS: (_namespace: string, name: string) => new Graphic(name),
  };
  #text = '';

  constructor(readonly localName: string) {}

  get textContent(): string {
    return this.#text + this.children.map((child) => child.textContent).join('');
  }

  set textContent(value: string) {
    this.#text = value;
    this.replaceChildren();
  }

  append(value: Graphic | string): void {
    if (typeof value === 'string') {
      const fragment = new Graphic('#text');
      fragment.textContent = value;
      this.children.push(fragment);
    } else {
      this.children.push(value);
    }
  }

  replaceChildren(): void {
    this.children.length = 0;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  getBBox(): { x: number; y: number; width: number; height: number } {
    if (this.children.length && this.localName === 'g') {
      const rows = this.children.map((child) => child.getBBox());
      const x = Math.min(...rows.map((row) => row.x));
      const y = Math.min(...rows.map((row) => row.y));
      return {
        x,
        y,
        width: Math.max(...rows.map((row) => row.x + row.width)) - x,
        height: Math.max(...rows.map((row) => row.y + row.height)) - y,
      };
    }
    const metric = (name: string, fallback = 0) => Number(this.attributes.get(name) ?? fallback);
    const size = metric('font-size', 16);
    return {
      x: metric('x', 240),
      y: metric('y', 180) - (this.localName === 'text' ? size * 0.8 : 0),
      width: metric('width', this.textContent.length * size * 0.5),
      height: metric('height', size),
    };
  }

  *descendants(): Generator<Graphic> {
    for (const child of this.children) {
      yield child;
      yield* child.descendants();
    }
  }
}

export function sampleStage<Data>(
  definition: SceneDefinition<Data>,
  data: Data,
): {
  stage: Stage<Data>;
  part: (id: string) => Graphic | undefined;
  partsInPaintOrder: () => string[];
} {
  const sink = new Graphic('svg');
  const stage = new Stage(sink as unknown as SVGSVGElement, definition, data, {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 0,
    ease: (progress) => progress,
    measureText: (text, size) => ({
      width: Array.from(text).length * size * 0.5,
      lineHeight: size,
    }),
    pointOnPath: () => [0, 0],
  });
  const part = (id: string) =>
    Array.from(sink.descendants()).find(({ attributes }) => attributes.get('part') === id);
  const partsInPaintOrder = () =>
    Array.from(sink.descendants()).flatMap(({ attributes }) => {
      const id = attributes.get('part');
      return id ? [id] : [];
    });
  return { stage, part, partsInPaintOrder };
}
