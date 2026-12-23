import type { ChartPlot } from './chart-plot';
import { svg } from './chart-svg';
import { crosshair, plotFrame, XTicks, YGrid } from './chart-axes';
import { chartColor } from './chart-data';
import { positionValue } from './chart-format';
import type { PlotContext } from './chart-layout';
import { extent, linear, linePath, type Point } from './chart-math';

export function drawTrend(
  context: PlotContext,
  active: number,
  continuous: boolean,
  zero: boolean,
  area: boolean,
): ChartPlot {
  const { bands, series, height, xText, xTick, yTick } = context;
  const width = context.width;
  const direct = series.some((item) => item.label !== '');
  const endSpace = direct
    ? Math.min(
        width * 0.4,
        series.reduce((max, item) => Math.max(max, item.label.length * 7 + 12), 0),
      )
    : 16;
  const frame = plotFrame(
    context,
    extent(
      bands.flatMap((band) => band.values.map((datum) => datum.value)),
      zero || area,
    ),
    endSpace,
  );
  const positions = bands.map((band, index) => (continuous ? positionValue(band.category) : index));
  const at = linear(extent(positions), [frame.start, frame.end]);
  const x = (index: number) => at(positions[index] ?? 0);
  const ends: { point: Point; label: string; slot: number }[] = [];
  const base = Math.max(frame.top, Math.min(frame.lower, frame.y.at(0)));
  const marks = series.map((item) => {
    const runs: Point[][] = [];
    let points: Point[] = [];
    bands.forEach((band, index) => {
      const current = band.values.find((datum) => datum.series === item);
      if (current) points.push([x(index), frame.y.at(current.value)]);
      else if (points.length) {
        runs.push(points);
        points = [];
      }
    });
    if (points.length) runs.push(points);
    const last = runs[runs.length - 1]?.at(-1);
    if (direct && last) ends.push({ point: last, label: item.label, slot: item.slot });
    return svg(
      'g',
      { key: item.slot, 'data-series': item.slot },
      runs.map((run, index) => {
        const line = linePath(run);
        const first = run[0];
        const last = run.at(-1);
        if (!first || !last) return null;
        return svg(
          'g',
          { key: index },
          area &&
            svg('path', {
              class: 'area',
              fill: chartColor(item.slot),
              d: `${line}L${String(last[0])},${String(base)}L${String(first[0])},${String(base)}Z`,
            }),
          run.length === 1
            ? svg('circle', {
                class: 'marker',
                fill: chartColor(item.slot),
                cx: first[0],
                cy: first[1],
                r: '4.5',
              })
            : svg('path', {
                class: 'line',
                stroke: chartColor(item.slot),
                d: line,
                'data-series': item.slot,
              }),
        );
      }),
    );
  });
  ends.sort((a, b) => a.point[1] - b.point[1]);
  let labelY = frame.top - 14;
  const directLabels = ends.map(({ point, label, slot }, index) => {
    const previous = labelY;
    const y = Math.min(
      frame.lower - (ends.length - index - 1) * 14,
      Math.max(point[1], previous + 14),
    );
    labelY = y;
    const fit = label.length * 7 > endSpace - 8;
    return svg(
      'g',
      { key: slot },
      svg('circle', { cx: point[0], cy: point[1], r: '3.5', fill: chartColor(slot) }),
      svg(
        'text',
        {
          class: area || series.length > 4 ? 'direct forced-label' : 'direct',
          x: point[0] + (context.rtl ? -8 : 8),
          y: y,
          dy: '.32em',
          textLength: fit ? endSpace - 8 : undefined,
          lengthAdjust: fit ? 'spacingAndGlyphs' : undefined,
        },
        label,
      ),
    );
  });
  const selected = bands[active];
  return {
    marks: svg('g', {}, marks, directLabels),
    grid: svg(
      'g',
      {},
      YGrid({ frame: frame, text: yTick }),
      XTicks({
        ticks: bands.map((band, index) => ({ x: x(index), text: xTick(band.category) })),
        y: height - 6,
        width,
        rtl: context.rtl,
      }),
    ),
    targets: bands.map((band, index) => ({
      title: xText(band.category),
      point: [
        x(index),
        band.values.reduce((top, datum) => Math.min(top, frame.y.at(datum.value)), frame.lower),
      ] as Point,
      values: band.values,
    })),
    crosshair:
      selected &&
      svg(
        'g',
        {},
        crosshair(x(active), frame.top, frame.lower),
        selected.values.map((datum, index) =>
          svg('circle', {
            key: index,
            class: 'marker',
            cx: x(active),
            cy: frame.y.at(datum.value),
            r: '4.5',
            fill: chartColor(datum.series.slot),
          }),
        ),
      ),
  };
}
