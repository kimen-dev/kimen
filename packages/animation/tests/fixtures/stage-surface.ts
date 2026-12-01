import { Stage, type SceneDefinition, type StageDefinition } from '../../src/engine/stage.js';

type Bounds = (part: string | undefined) => Pick<DOMRect, 'y' | 'height'>;

interface TestGeometry {
  bounds?: Bounds;
  clientBounds?: Bounds;
  screenScale?: number;
}

class SvgNode {
  readonly children: SvgNode[] = [];
  readonly attributes = new Map<string, string>();
  private parent?: SvgNode;
  readonly ownerDocument = {
    createElementNS: (_namespace: string, name: string) => new SvgNode(name, this.geometry),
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
    private readonly geometry: TestGeometry = {},
  ) {}

  get isConnected(): boolean {
    return this.geometry.bounds !== undefined || this.geometry.clientBounds !== undefined;
  }

  append(...nodes: SvgNode[]): void {
    for (const node of nodes) node.parent = this;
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
    if (this.geometry.bounds) return this.geometry.bounds(this.getAttribute('part'));
    throw new Error('Node fixtures do not measure browser layout');
  }

  getBoundingClientRect(): Pick<DOMRect, 'top' | 'bottom' | 'height'> {
    const part = this.getAttribute('part') ?? this.parent?.getAttribute('part');
    const box = this.geometry.clientBounds?.(part);
    if (!box) throw new Error('Node fixtures do not measure screen layout');
    return { top: box.y, bottom: box.y + box.height, height: box.height };
  }

  getScreenCTM(): Pick<DOMMatrix, 'd'> {
    return { d: this.geometry.screenScale ?? 1 };
  }

  querySelectorAll(tag: string): SvgNode[] {
    return this.children.flatMap((child) =>
      child.localName === tag
        ? [child, ...child.querySelectorAll(tag)]
        : child.querySelectorAll(tag),
    );
  }

  find(part: string): SvgNode | undefined {
    if (this.getAttribute('part') === part) return this;
    return this.children.map((child) => child.find(part)).find(Boolean);
  }
}

export function createStageSurface<Data>(
  definition: SceneDefinition<Data> | StageDefinition<Data>,
  data: Data,
  { fontScale = 1, ...geometry }: { fontScale?: number } & TestGeometry = {},
): { stage: Stage<Data>; svg: SvgNode } {
  const svg = new SvgNode('svg', geometry);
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
