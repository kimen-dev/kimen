import type { ChartPlot } from './chart-plot';
import { svg } from './chart-svg';
import { plotFrame, XTicks, YGrid } from './chart-axes';
import { chartColor } from './chart-data';
import { wrapLabel } from './chart-label';
import { numericAxis, type PlotContext, type PlotTarget } from './chart-layout';
import { extent, magnitudeOf, stackSegments } from './chart-math';

export function barPath(width: number, length: number, rounded: boolean): string {
  const radius = rounded ? Math.min(4, width / 2, length) : 0;
  if (length <= 0 || width <= 0) return '';
  return `M0,0V${String(-length + radius)}Q0,${String(-length)} ${String(radius)},${String(-length)}H${String(width - radius)}Q${String(width)},${String(-length)} ${String(width)},${String(-length + radius)}V0Z`;
}

export function drawBar(
  context: PlotContext,
  active: number,
  horizontal: boolean,
  stacked: boolean,
  highlight?: string,
  additionalMeasures: readonly number[] = [],
  minTargetSize = 24,
): ChartPlot & { measureAt: (value: number) => number } {
  const { bands, series, rtl, xText, yText, yTick } = context;
  const measures = bands.flatMap((band) => band.values.map(({ value }) => value));
  const exceedsRange =
    stacked &&
    bands.some((band) =>
      stackSegments(
        band.values.map(({ value }) => value),
        1,
      ).some(({ end }) => !Number.isFinite(end)),
    );
  const divisor = exceedsRange ? magnitudeOf(measures) : 1;
  const tick = (value: number, interval?: number) => {
    const restored = value * divisor;
    return Number.isFinite(restored)
      ? yTick(restored, interval === undefined ? undefined : interval * divisor)
      : '';
  };
  const placed = bands.map((band) => {
    const values = [...band.values].sort(
      (a, b) => series.indexOf(a.series) - series.indexOf(b.series),
    );
    const segments = stacked
      ? stackSegments(
          values.map((datum) => datum.value),
          divisor,
        )
      : values.map((datum) => ({ start: 0, end: datum.value }));
    return values.map((datum, index) => ({
      datum,
      ...(segments[index] ?? { start: 0, end: datum.value }),
    }));
  });
  const domain = extent(
    [
      ...placed.flatMap((band) => band.map(({ end }) => end)),
      ...additionalMeasures.map((value) => value / divisor),
    ],
    true,
  );
  const labels = bands.map(({ category }) => xText(category));
  const labelUnit = 11;
  const labelSpace = Math.min(
    context.width * 0.38,
    labels.reduce((max, label) => Math.max(max, label.length * labelUnit + 12), 24),
  );
  // SVG 1.1 cannot wrap text. Reuse the static ranking's grapheme-aware splitter.
  const limit = Math.max(1, Math.floor((labelSpace - 12) / labelUnit));
  const segmenter =
    horizontal && typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(context.locale)
      : undefined;
  const wrapped = horizontal ? labels.map((label) => wrapLabel(label, limit, segmenter)) : [];
  const row = Math.max(28, minTargetSize, ...wrapped.map((lines) => lines.length * 14 + 4));
  const height = horizontal ? Math.max(context.height, 39 + bands.length * row) : context.height;
  const initialFrame = plotFrame({ ...context, height, yTick: tick }, domain);
  const minPlotWidth = bands.length * minTargetSize;
  const ticks = numericAxis(domain, [0, 1]);
  // Centered localized ticks need room for their text on both sides.
  const tickWidth = Math.max(
    ...ticks.values.map((value) => tick(value, ticks.interval).length * 7),
  );
  const highlightValue =
    horizontal && highlight !== undefined
      ? placed.flatMap((segments, index) =>
          String(bands[index]?.category) === highlight && segments.length === 1
            ? [yText(segments[0]?.datum.value ?? 0)]
            : [],
        )
      : [];
  const endSpace = Math.max(
    12,
    tickWidth / 2 + 4,
    ...highlightValue.map((label) => label.length * 7 + 6),
  );
  const width = horizontal
    ? Math.max(
        context.width,
        labelSpace + endSpace + Math.max(1, ticks.values.length - 1) * (tickWidth + 8),
      )
    : Math.max(
        context.width,
        minPlotWidth + initialFrame.labelSpace + 12,
        initialFrame.labelSpace / 0.33,
      );
  const frame =
    width === context.width
      ? initialFrame
      : plotFrame({ ...context, width, height, yTick: tick }, domain);
  const horizontalAxis = numericAxis(
    domain,
    rtl ? [width - labelSpace, endSpace] : [labelSpace, width - endSpace],
  );
  const measure = horizontal ? horizontalAxis.at : frame.y.at;
  const strip = horizontal
    ? (frame.lower - frame.top) / bands.length
    : (frame.end - frame.start) / bands.length;
  const bandCenter = (index: number) =>
    (horizontal ? frame.top : frame.start) + strip * (index + 0.5);
  const slots = stacked
    ? 1
    : placed.reduce((max, band) => Math.max(max, band.length), series.length);
  const gap = 2;
  const thickness = Math.max(
    0,
    Math.min(44, (Math.abs(strip) * (slots > 1 ? 0.76 : 0.62) - gap * (slots - 1)) / slots),
  );
  const full = thickness * slots + gap * (slots - 1);
  const targets: PlotTarget[] = [];
  const marks = placed.map((segments, index) => {
    const center = bandCenter(index);
    const furthest = segments.reduce<number>(
      (max, segment) => (Math.abs(segment.end) > Math.abs(max) ? segment.end : max),
      0,
    );
    const edge = measure(furthest);
    targets.push({
      point: horizontal ? [edge, center] : [center, edge],
      title: xText(bands[index]?.category ?? null),
      values: segments.map(({ datum }) => datum),
      box: horizontal
        ? [
            Math.min(...horizontalAxis.values.map(measure)),
            center - strip / 2,
            Math.abs(width - labelSpace - endSpace),
            strip,
          ]
        : [center - Math.abs(strip) / 2, frame.top, Math.abs(strip), frame.lower - frame.top],
    });
    const singledOut =
      segments.length > 0 && series.length === 1 && highlight === String(bands[index]?.category);
    const onePerSeries =
      new Set(segments.map(({ datum }) => datum.series)).size === segments.length;
    return svg(
      'g',
      { key: index, class: active >= 0 && active !== index ? 'dim' : '' },
      segments.map(({ datum, start, end }, sub) => {
        const indexInBand = onePerSeries ? series.indexOf(datum.series) : sub;
        const offset = stacked
          ? 0
          : (thickness + gap) * (rtl && !horizontal ? slots - 1 - indexInBand : indexInBand);
        const base = center - full / 2 + offset;
        const direction = Math.sign(measure(end) - measure(start));
        const from = measure(start) + (stacked && start !== 0 ? direction * gap : 0);
        const length = Math.max(0, direction * (measure(end) - from));
        const outer =
          !stacked ||
          !segments
            .slice(sub + 1)
            .some((later) => Math.sign(later.datum.value) === Math.sign(datum.value));
        const transform = horizontal
          ? `matrix(0 1 ${String(-direction)} 0 ${String(from)} ${String(base)})`
          : `translate(${String(base)} ${String(from)}) scale(1 ${String(-direction)})`;
        const slot =
          series.length === 1 && highlight !== undefined && !singledOut ? 0 : datum.series.slot;
        const path = barPath(thickness, length, outer);
        return svg(
          'g',
          { key: sub, transform: transform },
          svg('path', { class: 'bar', d: path, fill: chartColor(slot), 'data-series': slot }),
          series.length > 1 &&
            svg('path', {
              class: stacked ? 'hatch stacked-hatch' : 'hatch',
              d: path,
              fill: `url(#hatch-${String(slot)})`,
            }),
        );
      }),
      singledOut &&
        svg(
          'text',
          {
            class: 'direct',
            x: horizontal ? edge + (rtl ? -6 : 6) : center,
            y: horizontal ? center : edge + (furthest < 0 ? 13 : -6),
            dy: horizontal ? '.32em' : '0',
            'text-anchor': horizontal ? 'start' : 'middle',
          },
          Number.isFinite(furthest * divisor) ? yText(furthest * divisor) : '—',
        ),
    );
  });
  const grid = horizontal
    ? svg(
        'g',
        {},
        horizontalAxis.values.map((value) =>
          svg(
            'g',
            { key: value },
            svg('line', {
              class: value === 0 ? 'axis' : 'grid horizontal-value-grid',
              x1: measure(value),
              x2: measure(value),
              y1: frame.top,
              y2: frame.lower,
            }),
            svg(
              'text',
              { class: 'tick', x: measure(value), y: height - 6, 'text-anchor': 'middle' },
              tick(value, horizontalAxis.interval),
            ),
          ),
        ),
        wrapped.map((lines, index) =>
          lines.map((line, ordinal) =>
            svg(
              'text',
              {
                key: `${String(index)}:${String(ordinal)}`,
                class: 'tick',
                x: rtl ? width - labelSpace + 8 : labelSpace - 8,
                y: bandCenter(index) + (ordinal - (lines.length - 1) / 2) * 14,
                dy: '.32em',
                'text-anchor': 'end',
              },
              line,
            ),
          ),
        ),
      )
    : svg(
        'g',
        {},
        YGrid({ frame: frame, text: tick }),
        XTicks({
          ticks: labels.map((text, index) => ({ x: bandCenter(index), text })),
          y: height - 6,
          width,
          rtl: context.rtl,
        }),
      );
  return { marks, targets, grid, width, height, measureAt: (value) => measure(value / divisor) };
}
