import type { ChartPlot } from './chart-plot';
import { svg } from './chart-svg';
import { plotFrame, XTicks, YGrid } from './chart-axes';
import { chartColor } from './chart-data';
import { positionValue, scatterSize, scatterSizeChannel } from './chart-format';
import { numericAxis, type PlotContext } from './chart-layout';
import { extent, linear, type Point } from './chart-math';
import type { ChartField, ChartSizeChannel } from './chart-types';

export function drawScatter(
  context: PlotContext,
  active: number,
  zero: boolean,
  xTitle: string,
  yTitle: string,
  sizeChannel?: ChartField | ChartSizeChannel,
  label?: string,
  includeXZero = false,
): ChartPlot {
  const { bands, height, rtl, width, xText, xTick, yTick } = context;
  const data = bands.flatMap((band) => band.values);
  const size = scatterSizeChannel(bands, sizeChannel)?.field;
  const frame = plotFrame(
    context,
    extent(
      data.map((datum) => datum.value),
      zero,
    ),
    23,
    24,
    36,
  );
  const xs = numericAxis(
    extent(
      bands.map((band) => positionValue(band.category)),
      includeXZero,
    ),
    [frame.start, frame.end],
    Math.min(5, Math.max(2, Math.floor(width / 85))),
  );
  const getSize = (row: (typeof data)[number]['row']) => (size ? (scatterSize(row, size) ?? 0) : 0);
  const area = linear(
    extent(
      data.map(({ row }) => getSize(row)),
      true,
    ),
    [25, 100],
  );
  const targets = data.map((datum) => ({
    datum,
    point: [xs.at(positionValue(datum.category)), frame.y.at(datum.value)] as Point,
    title:
      label && Object.hasOwn(datum.row, label)
        ? String(datum.row[label])
        : datum.series.label || xText(datum.category),
    values: [datum],
  }));
  return {
    marks: targets.map(({ point: [x, y], datum }, index) =>
      svg('circle', {
        key: index,
        class: `marker ${active === index ? 'point-active' : ''} ${size ? '' : 'fixed-dot'}`,
        'data-series': datum.series.slot,
        cx: x,
        cy: y,
        r: size ? Math.sqrt(area(getSize(datum.row))) : 5,
        fill: chartColor(datum.series.slot),
      }),
    ),
    targets,
    grid: svg(
      'g',
      {},
      YGrid({ frame: frame, text: yTick }),
      XTicks({
        ticks: xs.values.map((value) => ({ x: xs.at(value), text: xTick(value, xs.interval) })),
        y: height - 20,
      }),
      svg(
        'text',
        {
          class: 'direct',
          x: (frame.start + frame.end) / 2,
          y: height - 3,
          'text-anchor': 'middle',
        },
        xTitle,
      ),
      svg('text', { class: 'direct', x: rtl ? width : 0, y: '10' }, yTitle),
    ),
  };
}
