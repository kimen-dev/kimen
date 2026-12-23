import { plotFrame, XTicks, YGrid } from './chart-axes';
import { barPath } from './chart-bar';
import { histogramScale } from './chart-contract';
import { chartColor } from './chart-data';
import type { PlotContext, PlotTarget } from './chart-layout';
import { extent, linear } from './chart-math';
import type { ChartPlot } from './chart-plot';
import { svg, type SvgNode } from './chart-svg';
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
  const scale = histogramScale(low, high, binWidth, count);
  if (!scale) return [];

  const bins: Bin[] = [];
  const divisor = BigInt(scale.count);
  const precision = 10n ** 20n;
  let start = low;
  for (let index = 1; index <= scale.count; index++) {
    let end = high;
    if (index < scale.count) {
      // Convert to a double only after decimal interpolation, preserving nearby edges.
      const offset = BigInt(index);
      const digits =
        binWidth === undefined
          ? ((scale.start * divisor + scale.span * offset) * precision) / divisor
          : scale.start + scale.step * offset;
      const exponent = binWidth === undefined ? scale.exponent - 20 : scale.exponent;
      end = Number(`${String(digits)}e${String(exponent)}`);
    }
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
  rangeText: PlotContext['xTick'],
  minTargetSize = 24,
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
  const endSpace = Math.max(34, minTargetSize);
  const labelSpace = plotFrame(context, domain, endSpace, top).labelSpace;
  const width = Math.max(
    context.width,
    Math.max(72, labelSpace + endSpace) + bins.length * minTargetSize,
  );
  const frame = plotFrame({ ...context, width }, domain, endSpace, top);
  const x = linear([first.start, last.end], [frame.start, frame.end]);
  const targets: PlotTarget[] = [];
  const extensions: SvgNode[] = [];
  const marks = bins.map((bin, index) => {
    const start = x(bin.start);
    const end = x(bin.end);
    const left = Math.min(start, end);
    const size = Math.abs(end - start);
    const plotStart = Math.min(frame.start, frame.end);
    const plotEnd = Math.max(frame.start, frame.end);
    const center = left + size / 2;
    const inset = Math.min(1, size / 4);
    const markWidth = Math.max(1, size - 2 * inset);
    const markStart = Math.max(plotStart, Math.min(center - markWidth / 2, plotEnd - markWidth));
    const y = frame.y.at(bin.count);
    if (index === bins.length - 1 && size < minTargetSize) {
      extensions.push(
        svg('rect', {
          key: `hit-${String(index)}`,
          x: rtl ? left + size - minTargetSize : left,
          y: frame.top,
          width: minTargetSize,
          height: frame.lower - frame.top,
          fill: 'transparent',
          'data-target': index,
        }),
      );
    }
    const values = context.bands[index]?.values ?? [];
    targets.push({
      point: [center, y],
      title: histogramRange(bin, rangeText),
      values,
      box: [left, frame.top, size, frame.lower - frame.top],
    });
    return svg(
      'g',
      { key: index, class: active >= 0 && active !== index ? 'dim' : '' },
      svg('path', {
        class: 'bar',
        fill: chartColor(1),
        d: barPath(markWidth, frame.lower - y, true),
        'data-target': index,
        transform: `translate(${String(markStart)} ${String(frame.lower)})`,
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
      width,
      rtl: context.rtl,
    }),
  );
  return {
    width,
    marks: [
      extensions,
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
