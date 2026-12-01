import { MockDocument } from '@stencil/core/mock-doc';

import { Stage, type SceneDefinition, type StageDefinition } from '../../src/engine/stage.js';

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
