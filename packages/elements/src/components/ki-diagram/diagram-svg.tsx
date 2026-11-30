import { h } from '@stencil/core';

import { type DiagramLayout, LABEL_STEP } from './diagram-layout';

type Edge = DiagramLayout['edges'][number];
type DiagramNode = DiagramLayout['nodes'][number];

function textLines(x: number, y: number, lines: string[], className: string) {
  return lines.map((line, index) => (
    <text
      class={className}
      x={x}
      y={y + (index - (lines.length - 1) / 2) * LABEL_STEP}
      text-anchor="middle"
      dominant-baseline="central"
    >
      {line}
    </text>
  ));
}

function nodeShape({ x, y, width, height, shape }: DiagramNode) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  switch (shape) {
    case 'diamond':
      return (
        <polygon
          points={pointList([
            [x, y - halfHeight],
            [x + halfWidth, y],
            [x, y + halfHeight],
            [x - halfWidth, y],
          ])}
        />
      );
    case 'start':
    case 'circle':
      return <circle cx={x} cy={y} r={halfWidth} />;
    case 'end':
      return (
        <g>
          <circle cx={x} cy={y} r={halfWidth} />
          <circle class="terminal-dot" cx={x} cy={y} r={halfWidth * 0.6} />
        </g>
      );
    default:
      return (
        <rect
          x={x - halfWidth}
          y={y - halfHeight}
          width={width}
          height={height}
          rx={shape === 'pill' ? halfHeight : 0}
        />
      );
  }
}

function pointList(points: [number, number][]): string {
  return points.map((point) => point.join(',')).join(' ');
}

function edgeLine({ points, dashed, arrow }: Edge) {
  const end = points.at(-1);
  const penultimate = points.at(-2);
  if (!end || !penultimate) return null;
  const dx = Math.sign(end.x - penultimate.x);
  const dy = Math.sign(end.y - penultimate.y);
  const baseX = end.x - dx * 7;
  const baseY = end.y - dy * 7;
  return (
    <g>
      <polyline
        class={dashed ? 'edge dashed' : 'edge'}
        points={pointList(points.map(({ x, y }) => [x, y]))}
      />
      {arrow && (
        <polygon
          class="arrow"
          points={pointList([
            [end.x, end.y],
            [baseX - dy * 3, baseY + dx * 3],
            [baseX + dy * 3, baseY - dx * 3],
          ])}
        />
      )}
    </g>
  );
}

export function diagramSvg(layout: DiagramLayout, heading: string, description: string) {
  const { width, height, lifelines, nodes, edges } = layout;
  return (
    <svg
      part="diagram"
      role="img"
      aria-labelledby="heading"
      aria-describedby="description"
      width={width}
      height={height}
      viewBox={[0, 0, width, height].join(' ')}
    >
      <title>{heading}</title>
      <desc>{description}</desc>
      <rect class="canvas" width="100%" height="100%" />
      {lifelines.map(({ x, top, bottom }) => (
        <line class="edge dashed" x1={x} x2={x} y1={top} y2={bottom} />
      ))}
      {edges.map(edgeLine)}
      {nodes.map((node) => (
        <g class="node" data-shape={node.shape} data-start={node.start ? '' : undefined}>
          {nodeShape(node)}
          {textLines(node.x, node.y, node.lines, 'node-label')}
        </g>
      ))}
      {edges.map(({ label }) => textLines(label.x, label.y, label.lines, 'edge-label'))}
    </svg>
  );
}

const PAINT_PROPERTIES = [
  'fill',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-linecap',
  'stroke-linejoin',
  'paint-order',
  'rx',
  'font-family',
  'font-size',
  'font-weight',
  'unicode-bidi',
];

export function serializeDiagram(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  // The download uses its own title and description and carries the current token values.
  copy.removeAttribute('aria-labelledby');
  copy.removeAttribute('aria-describedby');
  // eslint-disable-next-line no-control-regex -- XML 1.0 disallows these code points.
  const invalidXml = /[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu;
  const walker = copy.ownerDocument.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    text.data = text.data.replace(invalidXml, '�');
  }
  const originals = svg.querySelectorAll<SVGElement>('rect, circle, line, polyline, polygon, text');
  const shapes = copy.querySelectorAll<SVGElement>('rect, circle, line, polyline, polygon, text');
  for (const [index, original] of originals.entries()) {
    const paint = getComputedStyle(original);
    const shape = shapes.item(index);
    for (const property of PAINT_PROPERTIES) {
      let value = paint.getPropertyValue(property);
      if (property === 'fill' || property === 'stroke') {
        if (value.toLowerCase() === 'currentcolor') value = paint.color;
        if (value !== 'none' && !CSS.supports('color', value)) value = 'none';
      }
      shape.style.setProperty(property, value);
    }
  }

  return new XMLSerializer().serializeToString(copy);
}

export function downloadDiagram(doc: Document, svg: string): void {
  const file = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const anchor = doc.createElement('a');
  const url = URL.createObjectURL(file);
  anchor.href = url;
  anchor.download = 'diagram.svg';
  // Attaching the link also supports engines that ignore detached downloads.
  anchor.hidden = true;
  doc.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
