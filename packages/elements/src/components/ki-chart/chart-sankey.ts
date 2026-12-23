import { chartColor, type Series } from './chart-data';
import type { PlotContext, PlotTarget } from './chart-layout';
import type { Point } from './chart-math';
import type { ChartPlot } from './chart-plot';
import { layoutSankey, type SankeyGraph } from './chart-sankey-layout';
import { svg } from './chart-svg';

function cubic(from: Point, to: Point): string {
  const mid = (from[0] + to[0]) / 2;
  const control = [[mid, from[1]], [mid, to[1]], to].map((point) => point.join(',')).join(' ');
  return `${from.join(',')}C${control}`;
}

export function drawSankey(
  context: PlotContext,
  graph: SankeyGraph,
  active: number,
  highlight?: string,
): ChartPlot {
  const { rtl, height, yText } = context;
  // Columns closer than this have no room for a name; the plot then scrolls.
  const width = Math.max(context.width, 80 * graph.columns.length, 200);
  const { nodes, links, nodeWidth } = layoutSankey(graph, width, height - 12, rtl);
  const highlighted = nodes.find(({ id, label }) => id === highlight || label === highlight)?.id;
  const series: Series = { slot: 1, key: null, label: '' };
  const flows = links.map(({ link, source, target, from: [x0, y0], to: [x1, y1], width }, key) => {
    const mid = (x0 + x1) / 2;
    const point = [mid, (y0 + y1 + width) / 2 + 6] as const;
    const title = `${source.label} → ${target.label}`;
    const hot = source.id === highlighted || target.id === highlighted;
    const ink = chartColor(hot ? 1 : 0);
    const upper = cubic([x0, y0 + 6], [x1, y1 + 6]);
    const lower = cubic([x1, y1 + width + 6], [x0, y0 + width + 6]);
    const middle = cubic([x0, y0 + width / 2 + 6], [x1, y1 + width / 2 + 6]);
    const targetData: PlotTarget = {
      point,
      title,
      values: [
        {
          row: { source: source.id, target: target.id, value: link.value },
          category: title,
          value: link.value,
          series,
        },
      ],
      summary: { value: link.value, share: link.value / graph.divisor / graph.total },
    };
    return {
      target: targetData,
      hit: (index: number) =>
        svg('path', {
          key: `hit-${String(key)}`,
          class: 'flow-hit',
          d: `M${middle}`,
          'data-target': index,
        }),
      draw: (index: number) =>
        svg(
          'g',
          { key },
          svg('path', {
            class: `flow${hot ? ' flow-highlight' : ''}${index === active ? ' flow-active' : ''}`,
            d: `M${upper}L${lower}Z`,
            fill: ink,
            stroke: 'var(--ki-chart-fg)',
            'data-target': index,
          }),
          hot && svg('path', { class: 'flow-route', d: `M${middle}` }),
        ),
    };
  });
  const blocks = nodes.map((node) => {
    const { id, label, value, x, y, height, last } = node;
    const center = y + height / 2 + 6;
    const point = [x + nodeWidth / 2, center] as const;
    const target: PlotTarget = {
      point,
      title: label,
      values: value === undefined ? [] : [{ row: { id, value }, category: label, value, series }],
    };
    const position = last ? point[0] + (rtl ? 12 : -12) : point[0] + (rtl ? -12 : 12);
    const gutter = width / (graph.columns.length - 1) - 24;
    const room = Math.floor(gutter / 8);
    const text = label.length > room ? `${label.slice(0, room - 1)}…` : label;
    const amount = value === undefined ? '' : yText(value);
    // Two labels face each other across a gutter: where one line would take
    // more than half of it, the amount goes under the name.
    const stacked = amount !== '' && (text.length + amount.length + 1) * 7 > gutter / 2;
    const hitWidth = 24;
    return {
      target,
      draw: (index: number) =>
        svg(
          'g',
          { key: id, 'data-target': index },
          svg('rect', {
            x: Math.max(0, Math.min(point[0] - hitWidth / 2, width - hitWidth)),
            y: Math.max(0, center - 12),
            width: hitWidth,
            height: 24,
            fill: 'transparent',
          }),
          svg('rect', {
            class: `flow-node${id === highlighted ? ' flow-node-highlight' : ''}${index === active ? ' flow-active' : ''}`,
            x,
            y: y + 6,
            width: nodeWidth,
            height,
            rx: 2,
            fill: id === highlighted ? chartColor(1) : 'var(--ki-chart-label)',
          }),
        ),
      label: (index: number) => {
        const line = (name: string, at: number, content: string) =>
          svg(
            'text',
            {
              key: name,
              class: 'tick chart-halo',
              x: position,
              y: at,
              dy: '.32em',
              'text-anchor': last ? 'end' : 'start',
              'data-target': index,
            },
            content,
          );
        return stacked
          ? [line(id, center - 7, text), line(`${id}:amount`, center + 7, amount)]
          : line(id, center, [text, amount].filter(Boolean).join(' '));
      },
    };
  });
  const items = [...blocks, ...flows].sort(
    ({ target: a }, { target: b }) =>
      (rtl ? b.point[0] - a.point[0] : a.point[0] - b.point[0]) || a.point[1] - b.point[1],
  );
  const indices = new Map(items.map((item, index) => [item, index]));
  return {
    width,
    marks: [
      flows.map((item) => item.hit(indices.get(item) ?? -1)),
      flows.map((item) => item.draw(indices.get(item) ?? -1)),
      blocks.map((item) => item.draw(indices.get(item) ?? -1)),
      svg(
        'g',
        { class: 'plot-labels' },
        blocks.map((item) => item.label(indices.get(item) ?? -1)),
      ),
    ],
    targets: items.map(({ target }) => target),
  };
}
