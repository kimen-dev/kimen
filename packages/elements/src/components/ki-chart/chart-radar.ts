import { chartColor } from './chart-data';
import type { PlotContext, PlotTarget } from './chart-layout';
import { linear, type Point } from './chart-math';
import type { ChartPlot } from './chart-plot';
import { svg } from './chart-svg';

export function drawRadar(context: PlotContext, max: number, active: number): ChartPlot {
  const { bands, series, height, rtl, xText, yTick } = context;
  const width = Math.max(280, context.width);
  const center: Point = [width / 2, height / 2];
  const radius = Math.min(width * 0.31, height / 2 - 24);
  const radiusAt = linear([0, max], [0, radius]);
  const step = ((rtl ? -1 : 1) * 2 * Math.PI) / bands.length;
  const point = (index: number, length: number): Point => [
    center[0] + Math.sin(index * step) * length,
    center[1] - Math.cos(index * step) * length,
  ];
  const polygon = (points: readonly Point[]) => points.map((point) => point.join(',')).join(' ');
  const targets: PlotTarget[] = [];
  const rings = [0.25, 0.5, 0.75, 1].map((share) => {
    const [x, y] = point(0.5, radius * share);
    return {
      line: svg('polygon', {
        key: `ring-line-${String(share)}`,
        class: share === 1 ? 'axis radar-ring' : 'grid radar-ring',
        points: polygon(bands.map((_, index) => point(index, radius * share))),
      }),
      label: svg(
        'text',
        {
          key: `ring-${String(share)}`,
          class: 'tick chart-halo',
          x,
          y,
          dy: '.32em',
          'text-anchor': 'middle',
        },
        yTick(max * share, max / 4),
      ),
    };
  });
  const spokes = bands.map((band, index) => {
    const [x, y] = point(index, radius);
    const [lx, ly] = point(index, radius + 10);
    const anchor =
      Math.abs(lx - center[0]) < 8 ? 'middle' : lx > center[0] !== rtl ? 'start' : 'end';
    const title = xText(band.category);
    const room = anchor === 'middle' ? width / 2 : Math.max(14, Math.min(lx, width - lx));
    const maxLength = Math.floor(room / 6);
    targets.push({ title, point: [x, y], values: band.values });
    return {
      line: svg('line', {
        key: `spoke-line-${String(index)}`,
        class: index === active ? 'axis point-active' : 'grid',
        x1: center[0],
        y1: center[1],
        x2: x,
        y2: y,
      }),
      label: svg(
        'text',
        {
          key: `spoke-${String(index)}`,
          class: 'tick chart-halo',
          x: lx,
          y: ly,
          dy: '.32em',
          'text-anchor': anchor,
        },
        title.length > maxLength ? `${title.slice(0, maxLength - 1)}…` : title,
      ),
    };
  });
  const items = series.map(({ slot }) => {
    const points = bands.map((band, index) =>
      point(index, radiusAt(band.values.find(({ series }) => series.slot === slot)?.value ?? 0)),
    );
    const shape = polygon(points);
    return svg(
      'g',
      { key: slot },
      svg('polygon', { class: 'area', fill: chartColor(slot), points: shape }),
      svg('polygon', {
        class: 'line',
        stroke: chartColor(slot),
        points: shape,
        'data-series': slot,
      }),
      points.map(([x, y], index) =>
        svg('circle', {
          key: index,
          class: index === active ? 'marker fixed-dot point-active' : 'marker fixed-dot',
          cx: x,
          cy: y,
          r: 4,
          fill: chartColor(slot),
          'data-series': slot,
        }),
      ),
    );
  });
  const hitAreas = bands.map((_, index) =>
    svg('polygon', {
      key: index,
      points: polygon([
        center,
        point(index - 0.5, radius + 24),
        point(index, radius + 24),
        point(index + 0.5, radius + 24),
      ]),
      fill: 'transparent',
      'data-target': index,
    }),
  );
  return {
    width,
    grid: spokes.map(({ line }) => line),
    marks: [
      items,
      rings.map(({ line }) => line),
      hitAreas,
      svg(
        'g',
        { class: 'plot-labels' },
        spokes.map(({ label }) => label),
        rings.map(({ label }) => label),
      ),
    ],
    targets,
  };
}
