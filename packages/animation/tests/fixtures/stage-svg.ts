import {
  Stage,
  type SceneDefinition,
  type StageDefinition,
  type StageOptions,
} from '../../src/engine/stage.js';

/** Minimal SVG writer target for deterministic geometry and attribute assertions. */
export class StageSvgNode {
  readonly children: StageSvgNode[] = [];
  readonly style: Record<string, string> = {};
  readonly attributes = new Map<string, string>();
  readonly namespaceURI = 'http://www.w3.org/2000/svg';
  readonly ownerDocument = {
    createElementNS: (_namespace: string, tag: string): StageSvgNode =>
      new StageSvgNode(tag, this.isConnected),
  };
  textContent = '';

  constructor(
    readonly localName: string,
    readonly isConnected = false,
  ) {}

  append(...children: (StageSvgNode | string)[]): void {
    for (const child of children) {
      if (typeof child === 'string') this.textContent += child;
      else this.children.push(child);
    }
  }

  replaceChildren(): void {
    this.textContent = '';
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

  getComputedTextLength(): number {
    return this.getBBox().width;
  }

  getBBox(): { x: number; y: number; width: number; height: number } {
    return {
      x: Number(this.getAttribute('x')),
      y: Number(this.getAttribute('y')),
      width: Number(this.getAttribute('width')),
      height: Number(this.getAttribute('height')),
    };
  }

  descendants(): StageSvgNode[] {
    return this.children.flatMap((child) => [child, ...child.descendants()]);
  }

  part(id: string): StageSvgNode {
    const found = this.descendants().find((node) => node.getAttribute('part') === id);
    if (!found) throw new Error(`Missing scene part ${id}`);
    return found;
  }
}

export function sampleStage<Data>(
  definition: SceneDefinition<Data> | StageDefinition<Data>,
  data: Data,
  options: Partial<StageOptions> = {},
  svg = new StageSvgNode('svg'),
): { svg: StageSvgNode; stage: Stage<Data> } {
  const stage = new Stage(svg as unknown as SVGSVGElement, definition, data, {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 8,
    ease: (progress) => progress,
    measureText: (text, size) => ({ width: text.length * size * 0.5, lineHeight: size }),
    ...options,
  });
  return { svg, stage };
}
