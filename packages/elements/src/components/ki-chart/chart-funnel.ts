import { barPath } from './chart-bar';
import { chartColor, type Band } from './chart-data';
import type { PlotContext, PlotTarget } from './chart-layout';
import { extent, linear } from './chart-math';
import type { ChartPlot } from './chart-plot';
import { svg } from './chart-svg';

export function funnelRatios(
  bands: readonly Band[],
  index: number,
): { share: number | undefined; conversion: number | undefined; drop: number | undefined } {
  const value = bands[index]?.values[0]?.value;
  const first = bands[0]?.values[0]?.value;
  const previous = bands[index - 1]?.values[0]?.value;
  const ratio = (denominator: number | undefined) => {
    if (value === undefined || !denominator) return undefined;
    const result = value / denominator;
    return Number.isFinite(result) ? result : undefined;
  };
  const conversion = ratio(previous);
  return {
    share: ratio(first),
    conversion,
    drop: conversion === undefined ? undefined : 1 - conversion,
  };
}

export function drawFunnel(
  context: PlotContext,
  active: number,
  highlight: string | undefined,
  percent: (value: number) => string,
  shareLabel: string,
  conversionLabel: string,
  dropOffLabel: string,
): ChartPlot {
  const { bands, height, rtl, xText, yText } = context;
  // The narrowest drawing that still tells labels, bars and values apart. A
  // plot under it scrolls.
  const width = Math.max(200, context.width);
  const x = (value: number) => (rtl ? width - value : value);
  const labels = bands.map(({ category }) => xText(category));
  const labelSpace = Math.min(
    width * 0.32,
    labels.reduce((size, label) => Math.max(size, label.length * 7 + 12), 52),
  );
  // Between a bar and its value, reserved with the text.
  const valueGap = 8;
  const valueSpace = Math.min(
    width * 0.5,
    bands.reduce((size, band) => {
      const value = band.values[0]?.value;
      return value === undefined ? size : Math.max(size, (yText(value).length + 8) * 7 + valueGap);
    }, 80),
  );
  const [min, max] = extent(
    bands.flatMap((band) => band.values.map(({ value }) => value)),
    true,
  );
  const barWidth = linear([min, max], [0, width - labelSpace - valueSpace]);
  const targets: PlotTarget[] = [];
  const step = height / bands.length;
  const marks = bands.map((band, index) => {
    const datum = band.values[0];
    const label = labels[index] ?? '';
    const y = index * step + 4;
    const size = datum?.value ? barWidth(datum.value) : 0;
    const singledOut = highlight === undefined || highlight === String(band.category);
    const { share, conversion, drop } = funnelRatios(bands, index);
    const extra = [
      { label: shareLabel, value: share },
      { label: conversionLabel, value: conversion },
      { label: dropOffLabel, value: drop },
    ].flatMap(({ label, value }) => (value === undefined ? [] : [{ label, text: percent(value) }]));
    targets.push({
      point: [x(labelSpace + size / 2), y + 15],
      title: label,
      values: band.values,
      extra,
      box: [0, y, width, 32],
    });
    const rates =
      conversion === undefined || drop === undefined
        ? undefined
        : `${conversionLabel} ${percent(conversion)} · ${dropOffLabel} ${percent(drop)}`;
    return svg(
      'g',
      { key: index, class: active >= 0 && active !== index ? 'dim' : '' },
      svg('path', {
        class: 'bar',
        fill: chartColor(singledOut ? 1 : 0),
        d: barPath(30, size, true),
        transform: `matrix(0 1 ${String(rtl ? 1 : -1)} 0 ${String(x(labelSpace))} ${String(y)})`,
      }),
      svg(
        'text',
        // A glyph may overhang its origin: start one unit inside the drawing.
        { class: 'tick', x: x(1), y: y + 19 },
        label.length * 7 > labelSpace
          ? `${label.slice(0, Math.floor(labelSpace / 7) - 1)}…`
          : label,
      ),
      datum &&
        svg(
          'text',
          { class: 'direct', x: x(labelSpace + size + valueGap), y: y + 19 },
          [yText(datum.value), share === undefined ? '' : percent(share)]
            .filter(Boolean)
            .join(' · '),
        ),
      rates !== undefined &&
        svg(
          'text',
          {
            class: singledOut ? 'direct' : 'tick',
            // Over its bar, unless the line would then cross the far edge.
            x: x(Math.max(1, Math.min(labelSpace, width - rates.length * 7))),
            y: y - 5,
          },
          rates,
        ),
    );
  });
  return { width, marks, targets };
}
