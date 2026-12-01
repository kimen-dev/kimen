import {
  Stage,
  type SceneDefinition,
  type StageDefinition,
  type StageOptions,
} from '../../src/engine/stage.js';

/** SVG writer double for deterministic attributes and paint, with no browser layout. */
export class PaintedNode {
  readonly children: PaintedNode[] = [];
  readonly attributes = new Map<string, string>();
  readonly style: Record<string, string | ((name: string, value: string) => void)> = {
    setProperty: (name, value) => {
      this.style[name] = value;
    },
  };
  readonly isConnected = false;
  textContent = '';
  readonly ownerDocument = {
    createElementNS: (_namespace: string | null, tag: string): PaintedNode => new PaintedNode(tag),
  };

  constructor(readonly localName: string) {}

  append(...children: PaintedNode[]): void {
    this.children.push(...children);
  }

  replaceChildren(): void {
    this.children.length = 0;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  find(part: string): PaintedNode | undefined {
    if (this.getAttribute('part') === part) return this;
    for (const child of this.children) {
      const match = child.find(part);
      if (match) return match;
    }
  }
}

export function paintedStage<Data>(
  definition: SceneDefinition<Data> | StageDefinition<Data>,
  data: Data,
  options: Partial<StageOptions> = {},
): { svg: PaintedNode; stage: Stage<Data> } {
  const svg = new PaintedNode('svg');
  const stage = new Stage(svg as unknown as SVGSVGElement, definition, data, {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 8,
    ease: (progress) => progress,
    measureText: (text, size) => ({ width: text.length * size * 0.55, lineHeight: size * 1.1 }),
    pointOnPath: (path, fraction) => {
      const coords =
        path
          .getAttribute('d')
          ?.match(/-?[0-9.]+/gu)
          ?.map(Number) ?? [];
      const [x = 0, y = 0] = coords;
      const endX = path.getAttribute('d')?.includes('V') ? x : (coords.at(-2) ?? x);
      const endY = coords.at(-1) ?? y;
      return [x + (endX - x) * fraction, y + (endY - y) * fraction];
    },
    ...options,
  });
  return { svg, stage };
}
