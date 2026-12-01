import { Stage, type SceneDefinition, type StageDefinition } from '../../src/engine/stage.js';

type Bounds = (part: string | undefined) => Pick<DOMRect, 'y' | 'height'>;

class SvgNode {
  readonly children: SvgNode[] = [];
  readonly attributes = new Map<string, string>();
  readonly ownerDocument = {
    createElementNS: (_namespace: string, name: string) => new SvgNode(name, this.bounds),
  };
  readonly style = {
    opacity: '',
    fill: '',
    stroke: '',
    strokeOpacity: '',
    strokeDashoffset: '',
    setProperty: () => undefined,
  };
  textContent = '';

  constructor(
    readonly localName: string,
    private readonly bounds?: Bounds,
  ) {}

  get isConnected(): boolean {
    return this.bounds !== undefined;
  }

  append(...nodes: SvgNode[]): void {
    this.children.push(...nodes);
  }

  replaceChildren(): void {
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

  getBBox(): Pick<DOMRect, 'y' | 'height'> {
    if (this.bounds) return this.bounds(this.getAttribute('part'));
    throw new Error('Node fixtures do not measure browser layout');
  }

  find(part: string): SvgNode | undefined {
    if (this.getAttribute('part') === part) return this;
    return this.children.map((child) => child.find(part)).find(Boolean);
  }
}

export function createStageSurface<Data>(
  definition: SceneDefinition<Data> | StageDefinition<Data>,
  data: Data,
  { fontScale = 1, bounds }: { fontScale?: number; bounds?: Bounds } = {},
): { stage: Stage<Data>; svg: SvgNode } {
  const svg = new SvgNode('svg', bounds);
  const stage = new Stage(svg as unknown as SVGSVGElement, definition, data, {
    locale: 'en',
    fontScale,
    radiusScale: 1,
    rise: 8,
    ease: (progress) => progress,
    measureText: (text, size) => ({
      width: Array.from(text).length * size * 0.55,
      lineHeight: size * 1.1,
    }),
  });
  return { svg, stage };
}
