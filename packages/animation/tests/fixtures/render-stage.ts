import { MockDocument, type MockElement } from '@stencil/core/mock-doc';
import { Stage, type StageDefinition } from '../../src/engine/stage.js';

export function renderStage<Data>(
  definition: StageDefinition<Data>,
  data: Data,
  direction: 'ltr' | 'rtl' = 'ltr',
): { svg: SVGSVGElement; stage: Stage<Data> } {
  const document = new MockDocument();
  const svg = document.createElementNS(
    'http://www.w3.org/2000/svg',
    'svg',
  ) as unknown as SVGSVGElement;
  // The writer uses the SVG geometry method's presence to register graphics.
  const create = document.createElementNS.bind(document);
  document.createElementNS = (namespace, tagName) =>
    Object.assign(create(namespace, tagName) as MockElement, {
      getBBox: () => ({ x: 0, y: 0, width: 0, height: 0 }),
    });
  document.body.appendChild(svg as never);
  svg.replaceChildren = () => {
    svg.textContent = '';
  };
  const stage = new Stage(svg, definition, data, {
    locale: 'en',
    direction,
    fontScale: 1,
    radiusScale: 1,
    markRadiusScale: 0.5,
    rise: 0,
    ease: (progress) => progress,
    measureText: (text, size) => ({ width: (text.length * size) / 2, lineHeight: size }),
    pointOnPath: (_path, fraction) => [120 * fraction, 40],
  });
  return { svg, stage };
}
