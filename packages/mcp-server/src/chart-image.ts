import type { UiSpecNode } from '@kimen/catalog';

import { chartColor } from '../../elements/src/components/ki-chart/chart-data.js';
import { gridLegend } from '../../elements/src/components/ki-chart/chart-grid.js';
import { channelFormatter } from '../../elements/src/components/ki-chart/chart-format.js';
import {
  prepareChart,
  type ChartInputs,
} from '../../elements/src/components/ki-chart/chart-model.js';
import { donutParts } from '../../elements/src/components/ki-chart/chart-donut.js';
import {
  drawPlot,
  plotContext,
  plotHeight,
  type PlotOptions,
} from '../../elements/src/components/ki-chart/chart-plot.js';
import { drawBarList } from '../../elements/src/components/ki-chart/chart-static-ranking.js';
import { isSvgNode, svg, type SvgChild } from '../../elements/src/components/ki-chart/chart-svg.js';
import type {
  ChartData,
  ChartField,
  ChartOrientation,
  ChartType,
} from '../../elements/src/components/ki-chart/chart-types.js';
import { chartPalette } from './generated/chart-palette.js';

const STYLE =
  '.tick,.direct{fill:#4d4d4d;font-size:12px}.total{font-weight:bold;font-size:22px}.grid{stroke:#ddd}.horizontal-value-grid{display:none}.axis,.crosshair{stroke:#999}.line{fill:none;stroke-width:2}.area{opacity:.14}.marker,.slice{stroke:white;stroke-width:2}.forced-label,.hatch,.flow-hit,.flow-route{display:none}.radar-ring{fill:none}.flow{fill-opacity:.28}.flow-highlight{fill-opacity:.56}.chart-halo{paint-order:stroke;stroke:white;stroke-width:2}.reference{stroke:#4d4d4d;stroke-dasharray:4 3}.cell{stroke:#4d4d4d}.cell-pattern{stroke:#4d4d4d;stroke-width:2}.cell-step,.cell-status{fill:#4d4d4d;stroke:white;stroke-width:2;stroke-linejoin:round;paint-order:stroke fill;font-size:12px;font-weight:600}';

const xmlEntities: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

function escapeXml(value: string | number): string {
  // Encode text and quoted attributes from the typed SVG tree in one pass.
  return String(value).replace(
    // eslint-disable-next-line no-control-regex -- Strip characters XML 1.0 cannot represent.
    /[&<>"\x00-\x08\x0B\x0C\x0E-\x1F\uD800-\uDFFF\uFFFE\uFFFF]/gu,
    (character) => xmlEntities[character] ?? '',
  );
}

function serialize(child: SvgChild): string {
  if (isSvgNode(child)) {
    const attributes = Object.entries(child.attributes).flatMap(([name, value]) => {
      if (name === 'key' || name.startsWith('data-') || value === undefined) return [];
      const resolved =
        typeof value === 'string' && value.startsWith('var(')
          ? (chartPalette[value.slice(4, -1)] ?? 'currentColor')
          : value;
      return ` ${name}="${escapeXml(resolved)}"`;
    });
    return `<${child.tag}${attributes.join('')}>${child.children.map(serialize).join('')}</${child.tag}>`;
  }
  if (Array.isArray(child)) return (child as readonly SvgChild[]).map(serialize).join('');
  return typeof child === 'number' || typeof child === 'string' ? escapeXml(child) : '';
}

type ChartProps = NonNullable<UiSpecNode['props']>;

/** The caller passes only a spec already accepted by the guarded catalog. */
function read(value: unknown): unknown {
  return typeof value === 'string' ? JSON.parse(value) : value;
}

function chartImage(props: ChartProps): string | undefined {
  const data = read(props['data']) as ChartData | undefined;
  const type = props['type'] as ChartType;
  const other = String(props['other-label'] ?? 'Other');
  const missing = String(props['missing-value-label'] ?? '—');
  const color = read(props['color']) as ChartInputs['color'];
  const input = {
    type,
    ...Object.fromEntries(
      ['x', 'y', 'line', 'domain', 'markers', 'axes', 'nodes', 'links'].map((name) => [
        name,
        read(props[name]),
      ]),
    ),
    color,
    statuses: read(props['statuses']),
    summary: read(props['summary']),
    hrefField: read(props['href-field']),
    bins: props['bins'],
    binWidth: props['bin-width'],
    max: props['max'],
  } as ChartInputs;
  const model = prepareChart(data?.rows ?? [], input, new Map(), other);
  if (
    !model ||
    (!model.grid?.cells.length &&
      !model.sankey &&
      !model.overlay?.size &&
      !model.bands.some((band) => band.values.length))
  )
    return undefined;
  const { x, y } = model;

  const options: PlotOptions = {
    type,
    color,
    noDataLabel: String(props['no-data-label'] ?? 'No data'),
    orientation: props['orientation'] as ChartOrientation | undefined,
    stacked: props['stacked'] === true,
    highlight: props['highlight'] as string | undefined,
    size: props['size'] === undefined ? undefined : (read(props['size']) as ChartField | undefined),
    label:
      props['label'] === undefined ? undefined : (read(props['label']) as ChartField | undefined),
    centerLabel: props['center-label'] as string | undefined,
    missingValueLabel: missing,
    shareLabel: props['share-label'] as string | undefined,
    conversionLabel: props['conversion-label'] as string | undefined,
    dropOffLabel: props['drop-off-label'] as string | undefined,
  };
  const baseHeight = plotHeight(type, model, undefined, props['compact'] === true);
  const context = plotContext(model, 640, baseHeight, false, x, y, 'en');
  const donut = type === 'donut' ? donutParts(model.bands, other, x, y) : undefined;
  const plot =
    type === 'bar-list'
      ? drawBarList(context, options.highlight, missing)
      : drawPlot(context, options, x, y, -1, donut, model);
  if (!plot) return undefined;
  const height = plot.height ?? baseHeight;

  const percent = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 0 });
  const legend = model.grid
    ? gridLegend(
        model.grid,
        type === 'tracker',
        options.noDataLabel ?? '',
        color && 'type' in color ? channelFormatter(color, 'en') : String,
        props['low-label'] as string | undefined,
        props['high-label'] as string | undefined,
      ).map(({ label, color: ink, mark }) => ({ ink, text: label, line: false, mark }))
    : donut
      ? donut.parts.map(({ category, value, share, slot, label }) => ({
          ink: chartColor(slot),
          line: false,
          mark: undefined,
          text: `${label ?? context.xText(category)} · ${value === undefined ? missing : context.yText(value)} · ${percent.format(share)}`,
        }))
      : model.series
          .filter(({ label }) => label !== '')
          .map(({ slot, label }) => ({
            ink: chartColor(slot),
            text: label,
            line: type === 'combo' && slot === 1,
            mark: undefined,
          }));
  const width = plot.width ?? context.width;
  const image = svg(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: `0 0 ${String(width)} ${String(height + 40 + legend.length * 22)}`,
      'font-family': 'system-ui, sans-serif',
      role: 'img',
    },
    svg('title', {}, String(props['heading'])),
    svg('desc', {}, String(props['description'])),
    svg('style', {}, STYLE),
    svg('rect', { width: '100%', height: '100%', fill: 'white' }),
    svg('text', { x: 12, y: 22, 'font-weight': 600 }, String(props['heading'])),
    svg('g', { transform: 'translate(0 32)' }, plot.grid, plot.marks),
    legend.map(({ ink, text, line, mark }, index) => {
      const row = height + 42 + (index + 0.5) * 22;
      return svg(
        'g',
        {},
        line
          ? svg('line', {
              class: 'line',
              x1: 12,
              x2: 20,
              y1: row - 4,
              y2: row - 4,
              stroke: ink,
            })
          : svg('circle', { cx: 16, cy: row - 4, r: 4, fill: ink }),
        mark && svg('text', { x: 16, y: row, class: 'cell-status', 'text-anchor': 'middle' }, mark),
        svg('text', { x: 28, y: row, class: 'tick' }, text),
      );
    }),
  );
  return serialize(image);
}

interface ChartImageBlock {
  type: 'image';
  mimeType: 'image/svg+xml';
  data: string;
}

export function chartImageBlocks(root: UiSpecNode): ChartImageBlock[] {
  const images: ChartImageBlock[] = [];
  const nodes = [root];
  for (let node = nodes.pop(); node; node = nodes.pop()) {
    if (node.component === 'ki-chart' && node.props) {
      const svg = chartImage(node.props);
      if (svg)
        images.push({
          type: 'image',
          mimeType: 'image/svg+xml',
          data: Buffer.from(svg).toString('base64'),
        });
    }
    const children = Object.values(node.slots ?? {}).flat();
    for (let index = children.length - 1; index >= 0; index--) {
      const child = children[index];
      if (child && typeof child !== 'string') nodes.push(child);
    }
  }
  return images;
}
