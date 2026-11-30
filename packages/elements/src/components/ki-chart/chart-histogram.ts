import { plotFrame, XTicks, YGrid } from './chart-axes';
import { barPath } from './chart-bar';
import { chartLimits } from './chart-contract';
import { chartColor } from './chart-data';
import type { PlotContext, PlotTarget } from './chart-layout';
import { extent, linear } from './chart-math';
import type { ChartPlot } from './chart-plot';
import { svg } from './chart-svg';
import type { ChartDomain, ChartMarker } from './chart-types';

interface Bin {
  start: number;
  end: number;
  count: number;
}

/** Interior intervals exclude their upper edge. The final interval includes it. */
export function histogramBins(
  samples: readonly number[],
  domain?: ChartDomain,
  binWidth?: number,
  count = 10,
): Bin[] {
  const values = samples.filter(Number.isFinite);
  if (!values.length) return [];
  let [low, high] = domain ?? extent(values);
  if (!Number.isFinite(low) || !Number.isFinite(high) || (domain && low >= high)) return [];

  if (low === high) {
    const delta = binWidth ?? Math.max(1, Math.abs(low) * Number.EPSILON);
    if (Number.isFinite(high + delta) && high + delta > high) high += delta;
    else low -= delta;
    count = 1;
  }
  const span = high - low;
  if (binWidth !== undefined) {
    if (!Number.isFinite(binWidth) || binWidth <= 0) return [];
    const size = Number.isFinite(span) ? span / binWidth : high / binWidth - low / binWidth;
    count = Math.max(1, Math.ceil(Number(size.toPrecision(15))));
  }
  if (!Number.isInteger(count) || count < 1 || count > chartLimits.bins) return [];

  const bins: Bin[] = [];
  let start = low;
  for (let index = 1; index <= count; index++) {
    // Decimal widths that should meet an input value (0.1 * 3 and 0.3)
    // can differ by one ULP. Use their shared decimal precision for edges.
    const delta = binWidth === undefined ? undefined : index * binWidth;
    const edge =
      delta === undefined || binWidth === undefined
        ? low * (1 - index / count) + high * (index / count)
        : Number(
            (Number.isFinite(delta)
              ? low + delta
              : (low / 2 + (binWidth / 2) * index) * 2
            ).toPrecision(15),
          );
    const end = index === count ? high : Math.min(high, edge);
    if (end > start) {
      bins.push({ start, end, count: 0 });
      start = end;
    }
  }

  for (const value of values) {
    if (value < low || value > high) continue;
    const bin = bins.find((entry) => value < entry.end) ?? bins.at(-1);
    if (bin) bin.count++;
  }
  return bins;
}

export function histogramRange(bin: Bin, text: PlotContext['xTick']): string {
  const interval = bin.end - bin.start;
  return `${text(bin.start, interval)}–${text(bin.end, interval)}`;
}

export function drawHistogram(
  context: PlotContext,
  bins: readonly Bin[],
  markers: readonly ChartMarker[],
  active: number,
): ChartPlot | undefined {
  const first = bins[0];
  const last = bins.at(-1);
  if (!first || !last) return undefined;
  const { height, xTick, yTick, rtl } = context;
  const domain = extent(
    bins.map(({ count }) => count),
    true,
  );
  const markerRows = markers.filter(({ value }) => value >= first.start && value <= last.end);
  const top = 14 + 14 * markerRows.length;
  const width = Math.max(context.width, 72 + bins.length * 24);
  const frame = plotFrame({ ...context, width }, domain, 34, top);
  const x = linear([first.start, last.end], [frame.start, frame.end]);
  const targets: PlotTarget[] = [];
  const marks = bins.map((bin, index) => {
    const start = x(bin.start);
    const end = x(bin.end);
    const left = Math.min(start, end);
    const size = Math.abs(end - start);
    const y = frame.y.at(bin.count);
    const values = context.bands[index]?.values ?? [];
    targets.push({
      point: [left + size / 2, y],
      title: histogramRange(bin, xTick),
      values,
      box: [left, frame.top, size, frame.lower - frame.top],
    });
    return svg(
      'g',
      { key: index, class: active >= 0 && active !== index ? 'dim' : '' },
      svg('path', {
        class: 'bar',
        fill: chartColor(1),
        d: barPath(size - 2, frame.lower - y, true),
        transform: `translate(${String(left + 1)} ${String(frame.lower)})`,
      }),
    );
  });
  const ticks = [...bins.map(({ start }) => start), last.end];
  const interval = first.end - first.start;
  const grid = svg(
    'g',
    {},
    YGrid({ frame, text: yTick }),
    XTicks({
      ticks: ticks.map((edge) => ({ x: x(edge), text: xTick(edge, interval) })),
      y: height - 6,
    }),
  );
  return {
    width,
    marks: [
      marks,
      markerRows.map(({ label, value }, index) => {
        const at = x(value);
        const inward = at <= width / 2;
        return svg(
          'g',
          { key: index, 'pointer-events': 'none' },
          svg('line', { class: 'reference', x1: at, x2: at, y1: 14 + index * 14, y2: frame.lower }),
          svg(
            'text',
            {
              class: 'direct chart-halo',
              x: at + (inward ? 4 : -4),
              y: 12 + index * 14,
              'text-anchor': inward !== rtl ? 'start' : 'end',
            },
            `${label} ${context.xText(value)}`,
          ),
        );
      }),
    ],
    grid,
    targets,
  };
}
