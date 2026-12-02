import { MockDocument } from '@stencil/core/mock-doc';

import { Stage, type SceneDefinition, type StageDefinition } from '../../src/engine/stage.js';

class SvgStyle {
  fill = '';
  rx = '';
  stroke = '';
  strokeDasharray = '';
  strokeDashoffset = '';
  strokeOpacity = '';
  fontFamily = '';
  opacity = '';

  setProperty(name: string, value: string): void {
    if (name === 'rx') this.rx = value;
  }
}

/** In-memory SVG sink for deterministic engine tests without browser layout. */
export class SvgNode {
  readonly children: SvgNode[] = [];
  readonly style = new SvgStyle();
  readonly attributes = new Map<string, string>();
  readonly ownerDocument = {
    createElementNS: (_namespace: string, name: string): SvgNode => new SvgNode(name),
  };
  readonly isConnected = false;
  textContent = '';

  constructor(readonly localName: string) {}

  append(node: SvgNode): void {
    this.children.push(node);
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

  getBBox(): { x: number; y: number; width: number; height: number } {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  part(id: string): SvgNode | undefined {
    if (this.getAttribute('part') === id) return this;
    return this.children.map((node) => node.part(id)).find((node) => node !== undefined);
  }
}

export function paintScene<Data>(
  definition: SceneDefinition<Data>,
  data: Data,
): { stage: Stage<Data>; svg: SvgNode; part: (id: string) => SvgNode } {
  const svg = new SvgNode('svg');
  const stage = new Stage(svg as unknown as SVGSVGElement, definition, data, {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 6,
    ease: (progress) => progress,
    measureText: (text, size) => ({ width: text.length * size * 0.5, lineHeight: size }),
    pointOnPath: (path, fraction) => {
      const match = /^M([\d.]+) ([\d.]+)H([\d.]+)$/u.exec(path.getAttribute('d') ?? '');
      if (!match) throw new Error('Expected a horizontal path');
      const [x, y, end] = match.slice(1).map(Number);
      return [(x ?? 0) + ((end ?? 0) - (x ?? 0)) * fraction, y ?? 0];
    },
  });
  return {
    stage,
    svg,
    part(id) {
      const node = svg.part(id);
      if (!node) throw new Error(`Missing part ${id}`);
      return node;
    },
  };
}

interface TestFont {
  readonly advance?: number;
  readonly padding?: number;
  readonly ascent?: number;
  readonly descent?: number;
}

/** Exercise the engine writer with fixed metrics in Node. Browser suites check actual paint. */
export function testStage<Data>(
  definition: SceneDefinition<Data> | StageDefinition<Data>,
  data: Data,
  { advance = 0.5, padding = 0, ascent = 1, descent = 0.25 }: TestFont = {},
): { svg: SVGSVGElement; stage: Stage<Data> } {
  const doc = new MockDocument();
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg') as unknown as SVGSVGElement;
  const makeElement = doc.createElementNS.bind(doc);
  doc.createElementNS = (namespace, tagName) => {
    const node = makeElement(namespace, tagName) as unknown as SVGElement;
    (node as SVGGraphicsElement).getBBox = () => {
      if (tagName !== 'text') return { x: 0, y: 0, width: 0, height: 0 } as DOMRect;
      const size = Number(node.getAttribute('font-size'));
      const width = node.textContent.length * size * advance;
      const anchor = node.getAttribute('text-anchor');
      const align = anchor === 'middle' ? 0.5 : anchor === 'end' ? 1 : 0;
      return {
        x: Number(node.getAttribute('x')) - align * width - padding * size,
        y: Number(node.getAttribute('y')) - size * ascent,
        width: width + 2 * padding * size,
        height: size * (ascent + descent),
      } as DOMRect;
    };
    node.append = (...children) => {
      for (const child of children) {
        if (typeof child !== 'string') node.appendChild(child);
      }
    };
    return node;
  };
  svg.replaceChildren = () => {
    svg.textContent = '';
  };
  const stage = new Stage(svg, definition, data, {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 0,
    ease: (progress) => progress,
    measureText: (text, size) => ({ width: text.length * size * advance, lineHeight: size }),
  });
  return { svg, stage };
}
