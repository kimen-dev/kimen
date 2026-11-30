import { h } from '@stencil/core';
import { plotFrame, XTicks, YGrid } from './chart-axes';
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
) {
  const { bands, series, width, height, xText, xTick, yTick } = context;
  const direct = !area && series.length <= 4 && Boolean(series[0]?.label);
  const endSpace = direct
    ? Math.min(width * 0.25, Math.max(...series.map((item) => item.label.length * 7 + 12)))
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
    return (
      <g key={item.slot}>
        {runs.map((run, index) => {
          const line = linePath(run);
          const first = run[0];
          const last = run.at(-1);
          if (!first || !last) return null;
          return (
            <g key={index}>
              {area && (
                <path
                  class="area"
                  fill={chartColor(item.slot)}
                  d={`${line}L${String(last[0])},${String(base)}L${String(first[0])},${String(base)}Z`}
                />
              )}
              {run.length === 1 ? (
                <circle
                  class="marker"
                  fill={chartColor(item.slot)}
                  cx={first[0]}
                  cy={first[1]}
                  r="4.5"
                />
              ) : (
                <path class="line" stroke={chartColor(item.slot)} d={line} />
              )}
            </g>
          );
        })}
      </g>
    );
  });
  ends.sort((a, b) => a.point[1] - b.point[1]);
  const directLabels = ends.map(({ point, label, slot }, index) => {
    const previous = ends[index - 1]?.point[1] ?? frame.top - 14;
    const y = Math.min(
      frame.lower - (ends.length - index - 1) * 14,
      Math.max(point[1], previous + 14),
    );
    return (
      <g key={slot}>
        <circle cx={point[0]} cy={point[1]} r="3.5" fill={chartColor(slot)} />
        <text class="direct" x={point[0] + (context.rtl ? -8 : 8)} y={y} dy=".32em">
          {label}
        </text>
      </g>
    );
  });
  const selected = bands[active];
  return {
    marks: (
      <g>
        {marks}
        {directLabels}
      </g>
    ),
    grid: (
      <g>
        <YGrid frame={frame} text={yTick} />
        <XTicks
          ticks={bands.map((band, index) => ({ x: x(index), text: xTick(band.category) }))}
          y={height - 6}
        />
      </g>
    ),
    targets: bands.map((band, index) => ({
      title: xText(band.category),
      point: [x(index), Math.min(...band.values.map((datum) => frame.y.at(datum.value)))] as Point,
      values: band.values,
    })),
    crosshair: selected && (
      <g>
        <line class="crosshair" x1={x(active)} x2={x(active)} y1={frame.top} y2={frame.lower} />
        {selected.values.map((datum, index) => (
          <circle
            key={index}
            class="marker"
            cx={x(active)}
            cy={frame.y.at(datum.value)}
            r="4.5"
            fill={chartColor(datum.series.slot)}
          />
        ))}
      </g>
    ),
  };
}
