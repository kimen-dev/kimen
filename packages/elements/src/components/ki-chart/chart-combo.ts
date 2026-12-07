import { crosshair } from './chart-axes';
import { drawBar } from './chart-bar';
import { chartColor, type Datum } from './chart-data';
import type { PlotContext } from './chart-layout';
import { linePath, type Point } from './chart-math';
import type { ChartPlot } from './chart-plot';
import { svg } from './chart-svg';

export function drawCombo(
  context: PlotContext,
  overlay: ReadonlyMap<Datum['category'], Datum>,
  active: number,
  stacked: boolean,
  missing: string,
  minTargetSize?: number,
): ChartPlot {
  const { bands, series, rtl } = context;
  const last = series.at(-1);
  const barSeries = series.slice(0, -1);
  const plot = drawBar(
    { ...context, series: barSeries },
    active,
    false,
    stacked,
    undefined,
    [...overlay.values()].map(({ value }) => value),
    minTargetSize,
  );
  const runs: Point[][] = [];
  let run: Point[] = [];
  let labelPoint: Point | undefined;
  for (const [index, target] of plot.targets.entries()) {
    const band = bands[index];
    const datum = band && overlay.get(band.category);
    if (!datum) {
      if (run.length) runs.push(run);
      run = [];
      if (last) target.extra = [{ label: last.label, text: missing }];
      continue;
    }
    const point: Point = [target.point[0], plot.measureAt(datum.value)];
    run.push(point);
    labelPoint = point;
    if (!target.values.length) target.point = point;
    target.values.push(datum);
  }
  if (run.length) runs.push(run);
  const style = { stroke: chartColor(1), 'data-series': 1 };
  const current = plot.targets[active];
  const activeBand = bands[active];
  const currentLine = activeBand && overlay.get(activeBand.category);
  return {
    ...plot,
    crosshair:
      current?.box && crosshair(current.point[0], current.box[1], current.box[1] + current.box[3]),
    marks: [
      plot.marks,
      runs.map((points, key) => {
        const first = points[0];
        return points.length > 1
          ? svg('path', { key, class: 'line', d: linePath(points), ...style })
          : first &&
              svg('circle', {
                key,
                class: 'marker fixed-dot',
                cx: first[0],
                cy: first[1],
                fill: chartColor(1),
                r: 4,
                'data-series': 1,
              });
      }),
      current &&
        currentLine &&
        svg('circle', {
          class: 'marker fixed-dot point-active',
          cx: current.point[0],
          cy: plot.measureAt(currentLine.value),
          r: 4,
          fill: chartColor(1),
          'data-series': 1,
        }),
      last &&
        labelPoint &&
        svg(
          'text',
          {
            class: 'direct chart-halo',
            x: labelPoint[0] + (rtl ? 4 : -4),
            y: labelPoint[1] - 8,
            'text-anchor': 'end',
          },
          last.label,
        ),
    ],
  };
}
