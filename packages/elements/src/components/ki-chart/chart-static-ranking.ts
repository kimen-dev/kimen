import { rankedRows } from './chart-bar-list';
import type { PlotContext } from './chart-layout';
import type { ChartPlot } from './chart-plot';
import { svg } from './chart-svg';

function wrapLabel(label: string, limit: number, segmenter: Intl.Segmenter): string[] {
  const characters = Array.from(segmenter.segment(label.trim()), ({ segment }) => segment);
  const lines: string[] = [];
  let start = 0;
  while (start < characters.length) {
    const end = Math.min(start + limit, characters.length);
    let space = end;
    while (space > start && !/^\s/u.test(characters[space] ?? '')) space--;
    const stop = end < characters.length && space > start ? space : end;
    lines.push(characters.slice(start, stop).join('').trimEnd());
    start = stop;
    while (/^\s/u.test(characters[start] ?? '')) start++;
  }
  return lines;
}

/** Lay out the ranking in a static image, where HTML word wrapping is unavailable. */
export function drawBarList(
  context: PlotContext,
  highlight: string | undefined,
  missing: string,
): ChartPlot {
  const padding = 8;
  const lineHeight = 16;
  const valueColumn = context.width / 4;
  const labelColumn = context.width - valueColumn - padding * 3;
  const segmenter = new Intl.Segmenter();
  let height = 0;
  const marks = rankedRows(context).map(({ category, values, start, size }) => {
    const y = height;
    const value = values[0]?.value;
    const label = context.xText(category);
    const reading = value === undefined ? missing : context.yText(value);
    const lines = wrapLabel(label, Math.max(1, Math.floor(labelColumn / 12)), segmenter);
    const rowHeight = Math.max(32, lines.length * lineHeight + 12);
    height += rowHeight + 4;
    return svg(
      'g',
      {},
      svg('rect', {
        x: (context.width * start) / 100,
        y,
        width: (context.width * size) / 100,
        height: rowHeight,
        rx: 8,
        fill: String(category) === highlight ? 'var(--ki-chart-1)' : 'var(--ki-chart-neutral)',
        opacity: 0.24,
      }),
      lines.map((line, index) => {
        const fit = line.length * 14 >= labelColumn;
        return svg(
          'text',
          {
            x: padding,
            y: y + 20 + index * lineHeight,
            class: 'direct',
            textLength: fit ? labelColumn : undefined,
            lengthAdjust: fit ? 'spacingAndGlyphs' : undefined,
          },
          line,
        );
      }),
      svg(
        'text',
        {
          x: context.width - padding,
          y: y + 20,
          class: 'direct',
          'text-anchor': 'end',
          textLength: reading.length * 8 > valueColumn ? valueColumn : undefined,
          lengthAdjust: reading.length * 8 > valueColumn ? 'spacingAndGlyphs' : undefined,
        },
        reading,
      ),
    );
  });
  return { marks, targets: [], height };
}
