import { h } from '@stencil/core';
import { plotFrame, XTicks, YGrid } from './chart-axes';
import { chartColor } from './chart-data';
import { numericAxis, type PlotContext, type PlotTarget } from './chart-layout';
import { extent, stack } from './chart-math';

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
) {
  const { bands, series, rtl, width, height, xText, yText, yTick } = context;
  const placed = bands.map((band) => {
    const values = [...band.values].sort(
      (a, b) => series.indexOf(a.series) - series.indexOf(b.series),
    );
    const segments = stacked
      ? stack(values.map((datum) => datum.value))
      : values.map((datum) => ({ start: 0, end: datum.value }));
    return values.map((datum, index) => ({
      datum,
      ...(segments[index] ?? { start: 0, end: datum.value }),
    }));
  });
  const domain = extent(
    placed.flatMap((band) => band.map(({ end }) => end)),
    true,
  );
  const frame = plotFrame(context, domain);
  const labels = bands.map(({ category }) => xText(category));
  const labelSpace = Math.min(
    width * 0.38,
    Math.max(24, ...labels.map((label) => label.length * 7 + 9)),
  );
  const horizontalAxis = numericAxis(
    domain,
    rtl ? [width - labelSpace, 12] : [labelSpace, width - 12],
  );
  const measure = horizontal ? horizontalAxis.at : frame.y.at;
  const strip = horizontal
    ? (frame.lower - frame.top) / bands.length
    : (frame.end - frame.start) / bands.length;
  const bandCenter = (index: number) =>
    (horizontal ? frame.top : frame.start) + strip * (index + 0.5);
  const slots = stacked ? 1 : Math.max(series.length, ...placed.map((band) => band.length));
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
            Math.abs(width - labelSpace - 12),
            strip,
          ]
        : [center - Math.abs(strip) / 2, frame.top, Math.abs(strip), frame.lower - frame.top],
    });
    const singledOut = series.length === 1 && highlight === String(bands[index]?.category);
    const onePerSeries =
      new Set(segments.map(({ datum }) => datum.series)).size === segments.length;
    return (
      <g key={index} class={active >= 0 && active !== index ? 'dim' : ''}>
        {segments.map(({ datum, start, end }, sub) => {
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
          return (
            <g key={sub} transform={transform}>
              <path class="bar" d={path} fill={chartColor(slot)} />
              {stacked && <path class="hatch" d={path} fill={`url(#hatch-${String(slot)})`} />}
            </g>
          );
        })}
        {singledOut && (
          <text
            class="direct"
            x={horizontal ? edge + (rtl ? -6 : 6) : center}
            y={horizontal ? center : edge + (furthest < 0 ? 13 : -6)}
            dy={horizontal ? '.32em' : '0'}
            text-anchor={horizontal ? 'start' : 'middle'}
          >
            {yText(furthest)}
          </text>
        )}
      </g>
    );
  });
  const grid = horizontal ? (
    <g>
      {horizontalAxis.values.map((value) => (
        <g key={value}>
          <line
            class={value === 0 ? 'axis' : 'grid'}
            x1={measure(value)}
            x2={measure(value)}
            y1={frame.top}
            y2={frame.lower}
          />
          <text class="tick" x={measure(value)} y={height - 6} text-anchor="middle">
            {yTick(value)}
          </text>
        </g>
      ))}
      {labels.map((label, index) => (
        <text
          key={index}
          class="tick"
          x={rtl ? width - labelSpace + 8 : labelSpace - 8}
          y={bandCenter(index)}
          dy=".32em"
          text-anchor="end"
        >
          {label}
        </text>
      ))}
    </g>
  ) : (
    <g>
      <YGrid frame={frame} text={yTick} />
      <XTicks
        ticks={labels.map((text, index) => ({ x: bandCenter(index), text }))}
        y={height - 6}
      />
    </g>
  );
  return { marks, targets, grid };
}
