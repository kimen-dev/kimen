import { Stage, type SceneDefinition } from '../../src/engine/stage.js';

class SvgNode {
  readonly children: SvgNode[] = [];
  readonly attributes = new Map<string, string>();
  readonly ownerDocument = {
    createElementNS: (_namespace: string, name: string) => new SvgNode(name),
  };
  readonly style = {
    opacity: '',
    fill: '',
    stroke: '',
    strokeOpacity: '',
    strokeDashoffset: '',
    setProperty: () => undefined,
  };
  readonly isConnected = false;
  textContent = '';

  constructor(readonly localName: string) {}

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

  getBBox(): never {
    throw new Error('Node fixtures do not measure browser layout');
  }

  find(part: string): SvgNode | undefined {
    if (this.getAttribute('part') === part) return this;
    return this.children.map((child) => child.find(part)).find(Boolean);
  }
}

export function createStageSurface<Data>(
  definition: SceneDefinition<Data>,
  data: Data,
): { stage: Stage<Data>; svg: SvgNode } {
  const svg = new SvgNode('svg');
  const stage = new Stage(svg as unknown as SVGSVGElement, definition, data, {
    locale: 'en',
    fontScale: 1,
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
