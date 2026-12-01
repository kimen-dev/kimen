import { MockDocument } from '@stencil/core/mock-doc';

import { Stage, type SceneDefinition, type StageDefinition } from '../../src/engine/stage.js';

/** Exercise the engine writer with fixed metrics in Node. Browser suites check actual paint. */
export function testStage<Data>(
  definition: SceneDefinition<Data> | StageDefinition<Data>,
  data: Data,
): { svg: SVGSVGElement; stage: Stage<Data> } {
  const doc = new MockDocument();
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg') as unknown as SVGSVGElement;
  const makeElement = doc.createElementNS.bind(doc);
  doc.createElementNS = (namespace, tagName) => {
    const node = makeElement(namespace, tagName) as unknown as SVGElement;
    (node as SVGGraphicsElement).getBBox = () => ({ x: 0, y: 0, width: 0, height: 0 }) as DOMRect;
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
    measureText: (text, size) => ({ width: (text.length * size) / 2, lineHeight: size }),
  });
  return { svg, stage };
}
