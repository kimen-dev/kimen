import { Stage, type StageDefinition, type StageOptions } from '../src/engine/stage.js';

class SvgNode {
  readonly children: SvgNode[] = [];
  readonly attributes = new Map<string, string>();
  readonly style: Record<string, string> = {};
  readonly ownerDocument = {
    createElementNS: (_namespace: string, tag: string) => new SvgNode(tag),
  };
  readonly isConnected = false;
  #text = '';

  get textContent(): string {
    return this.#text + this.children.map((child) => child.textContent).join('');
  }

  set textContent(value: string) {
    this.replaceChildren();
    this.#text = value;
  }

  constructor(readonly localName: string) {}

  append(...nodes: (SvgNode | string)[]): void {
    for (const node of nodes) {
      if (typeof node === 'string') {
        const text = new SvgNode('#text');
        text.textContent = node;
        this.children.push(text);
      } else {
        this.children.push(node);
      }
    }
  }

  replaceChildren(): void {
    this.#text = '';
    this.children.length = 0;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  getAttribute(name: string): string | undefined {
    return this.attributes.get(name);
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  getBBox(): void {
    throw new Error('Tests inject path and text metrics');
  }

  descendants(): SvgNode[] {
    return this.children.flatMap((child) => [child, ...child.descendants()]);
  }
}

interface PaintedScene<Data> {
  readonly stage: Stage<Data>;
  readonly part: (id: string) => SvgNode;
  /** The accessible description of the whole stage. */
  readonly description: () => string;
}

export function paintScene<Data>(
  definition: ConstructorParameters<typeof Stage<Data>>[1],
  data: Data,
  options: Partial<StageOptions> = {},
): PaintedScene<Data> {
  const svg = new SvgNode('svg');
  const stage = new Stage(svg as unknown as SVGSVGElement, definition, data, {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 8,
    ease: (progress) => progress,
    measureText: (text, size) => ({ width: text.length * size * 0.6, lineHeight: size * 1.1 }),
    pointOnPath: (path, fraction) => {
      const match = /^M([\d.]+) ([\d.]+)V([\d.]+)$/u.exec(path.getAttribute('d') ?? '');
      if (!match) throw new Error('Expected a vertical path');
      return [
        Number(match[1]),
        Number(match[2]) + (Number(match[3]) - Number(match[2])) * fraction,
      ];
    },
    ...options,
  });
  return {
    stage,
    description: () =>
      svg.descendants().find((node) => node.localName === 'desc')?.textContent ?? '',
    part(id: string) {
      const part = svg.descendants().find((node) => node.getAttribute('part') === id);
      if (!part) throw new Error(`Missing part ${id}`);
      return part;
    },
  };
}

export function paintPrimitives(
  build: StageDefinition<null>['build'],
  options: Partial<StageOptions> = {},
): PaintedScene<null> {
  return paintScene(
    { build, schedule: () => ({ duration: 6, steps: [[0, 'Begin.']] }) },
    null,
    options,
  );
}
