import { isSvgNode, type SvgChild } from '#kimen-shared/chart-svg';
import { createElement, type ComponentType, type ReactNode } from 'react';
import { Circle, G, Line, Path, Polygon, Rect, Text } from 'react-native-svg';
import { formContrast } from './form-contrast.js';
import type { NativeTokens, NativeTypography } from './generated/theme-types.js';

const elements = {
  circle: Circle,
  g: G,
  line: Line,
  path: Path,
  polygon: Polygon,
  rect: Rect,
  text: Text,
};
const skipped = ['hatch', 'forced-label', 'flow-route'];
const outlines = ['bar', 'slice', 'marker', 'cell', 'flow-node'];

export function chartInk(value: string | number | undefined, tokens: NativeTokens) {
  if (typeof value !== 'string' || !value.startsWith('var(--')) return value;
  return tokens[value.slice(6, -1) as keyof NativeTokens] as string | undefined;
}

/** Chooses readable text over a matrix fill composited onto the chart. */
export function chartCellInk(fill: string, tokens: NativeTokens): string {
  const surface = tokens['ki-chart-bg'];
  const preferred = tokens['ki-chart-label'];
  const contrast = (ink: string) => formContrast(ink, fill, surface);
  if (contrast(preferred) >= 4.5) return preferred;
  const dark = tokens['ki-surface-black'];
  const light = tokens['ki-surface-white'];
  return contrast(dark) >= contrast(light) ? dark : light;
}

interface ChartPaint {
  readonly tokens: NativeTokens;
  readonly typography: NativeTypography;
  readonly activate: (index: number) => void;
  readonly direction: 'ltr' | 'rtl';
  readonly fontScale: number;
  readonly plotScale: number;
  readonly showHorizontalGrid: boolean;
}

/** The shared SVG model uses logical anchors. Native SVG uses physical anchors. */
function nativeAnchor(anchor: string | number | undefined, rtl: boolean) {
  if (!rtl || anchor === 'middle') return anchor;
  return anchor === 'end' ? 'start' : 'end';
}

export function paintChartSvg(
  child: SvgChild,
  paint: ChartPaint,
  key = 0,
  dim = false,
  cellInk?: string,
): ReactNode {
  const { tokens, typography, activate, direction, fontScale, plotScale, showHorizontalGrid } =
    paint;
  if (!isSvgNode(child)) {
    if (Array.isArray(child))
      return (child as readonly SvgChild[]).map((node, index) =>
        paintChartSvg(node, paint, index, dim, cellInk),
      );
    return typeof child === 'number' || typeof child === 'string' ? child : null;
  }
  if (!Object.hasOwn(elements, child.tag)) return null;
  const Component = elements[child.tag as keyof typeof elements];
  const {
    class: classes = '',
    key: markKey,
    fill,
    stroke,
    'data-target': target,
    'text-anchor': textAnchor,
    direction: labelDirection = direction,
    'dominant-baseline': alignmentBaseline,
    'stroke-width': strokeWidth,
    'stroke-dasharray': strokeDasharray,
    ...geometry
  } = child.attributes;
  const styles = String(classes).split(' ');
  const has = (name: string) => styles.includes(name);
  if (skipped.some(has)) return null;

  const weight = tokens['ki-chart-line-width'];
  const hairline = tokens['ki-chart-border-width'];
  const outline = tokens['ki-outline-strong'];
  const line = has('line');
  const filled = outlines.some(has);
  const fillInk = chartInk(fill, tokens);
  const ringMark = (has('marker') || has('slice')) && !dim && !has('point-active');
  const needsOutline =
    ringMark &&
    typeof fillInk === 'string' &&
    formContrast(fillInk, tokens['ki-chart-bg'], tokens['ki-chart-bg']) < 3;
  const surfaceRing = ringMark && !needsOutline;
  const guide = has('crosshair');
  const axis = has('axis');
  const grid = has('grid');
  const total = has('total');
  const label = child.tag === 'text';
  const face = total ? typography['heading-1'] : typography['caption-1'];
  const scaleLength = (value: string | number | undefined) =>
    value === undefined ? undefined : Number(value) * plotScale;
  const props = {
    ...Object.fromEntries(Object.entries(geometry).filter(([name]) => name !== 'data-series')),
    key: `${String(key)}:${String(markKey ?? '')}`,
    ...(target === undefined
      ? {}
      : {
          onPress: () => {
            activate(Number(target));
          },
        }),
    ...(label
      ? {
          testID: 'ki-chart-label-ink',
          // Text uses physical dp. Cancel the viewport scale for this node
          // after expressing its origin and font size in the same units.
          ...(plotScale === 1
            ? {}
            : {
                x: scaleLength(geometry['x']),
                y: scaleLength(geometry['y']),
                textLength: scaleLength(geometry['textLength']),
                transform: `scale(${String(1 / plotScale)})`,
              }),
          fontSize: face.fontSize * fontScale,
          fontFamily: face.fontFamily,
          ...(has('tick') ? { fontWeight: tokens['ki-typography-weight-body-normal'] } : {}),
          textAnchor: nativeAnchor(textAnchor, labelDirection === 'rtl'),
          alignmentBaseline,
          fill: cellInk ?? tokens[total ? 'ki-chart-fg' : 'ki-chart-label'],
        }
      : {}),
    ...(label || fill === undefined ? {} : { fill: dim && filled ? 'none' : fillInk }),
    ...(has('fixed-dot') ? { r: tokens['ki-chart-dot-size'] / 2 } : {}),
    ...(line ? { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } : {}),
    ...(has('radar-ring') || has('cell-pattern') ? { fill: 'none' } : {}),
    ...(has('area') ? { opacity: tokens['ki-chart-area-opacity'] } : {}),
    ...(has('horizontal-value-grid') && !showHorizontalGrid ? { opacity: 0 } : {}),
    ...(has('flow')
      ? {
          fillOpacity: has('flow-active')
            ? 1
            : tokens['ki-chart-area-opacity'] * (has('flow-highlight') ? 4 : 2),
        }
      : {}),
    ...(has('flow-hit') ? { fill: 'none' } : {}),
    stroke: has('flow-hit')
      ? tokens['ki-surface-transparent']
      : surfaceRing
        ? tokens['ki-chart-bg']
        : has('point-active') || has('flow-active') || filled || has('cell-pattern')
          ? outline
          : grid
            ? tokens['ki-chart-grid']
            : axis || guide
              ? tokens['ki-chart-axis']
              : has('reference')
                ? tokens['ki-chart-fg']
                : chartInk(stroke, tokens),
    strokeWidth: has('flow-hit')
      ? tokens['ki-control-size-touch']
      : needsOutline
        ? weight + 2 * hairline
        : surfaceRing || line || has('point-active') || has('flow-active')
          ? weight
          : filled ||
              grid ||
              axis ||
              guide ||
              has('reference') ||
              has('cell-pattern') ||
              has('flow')
            ? hairline
            : strokeWidth,
    strokeDasharray: has('reference') || guide ? tokens['ki-chart-swatch-radius'] : strokeDasharray,
  };
  const Geometry = Component as ComponentType<typeof props>;
  const cell =
    child.tag === 'g'
      ? child.children.find(
          (node) =>
            isSvgNode(node) &&
            (node.attributes['class'] === 'cell' ||
              node.attributes['class'] === 'cell point-active'),
        )
      : undefined;
  const cellFill = isSvgNode(cell) ? chartInk(cell.attributes['fill'], tokens) : undefined;
  const ink = typeof cellFill === 'string' ? chartCellInk(cellFill, tokens) : undefined;
  const children = child.children.map((node, index) =>
    paintChartSvg(node, paint, index, dim || has('dim'), ink),
  );
  if (label && has('chart-halo')) {
    // Paint the stroke behind the foreground, as on the web SVG.
    const surface = tokens['ki-chart-bg'];
    const halo = {
      ...props,
      key: 'halo',
      testID: 'ki-chart-label-halo',
      fill: surface,
      stroke: surface,
      strokeWidth: weight,
      strokeLinejoin: 'round',
      pointerEvents: 'none',
    };
    delete halo.onPress;
    return (
      <G key={props.key}>
        {createElement(Geometry, halo, children)}
        {createElement(Geometry, { ...props, key: 'ink' }, children)}
      </G>
    );
  }
  if (guide) {
    // At least one opaque band contrasts with every possible composited fill.
    return (
      <G key={props.key}>
        {createElement(Geometry, {
          ...props,
          key: 'halo',
          stroke: tokens['ki-surface-white'],
          strokeWidth: weight + 2 * hairline,
        })}
        {createElement(Geometry, {
          ...props,
          key: 'ink',
          stroke: tokens['ki-surface-black'],
          strokeWidth: weight,
        })}
      </G>
    );
  }
  if (needsOutline) {
    // Keep an edge on both sides of the two-unit surface separator when
    // the series fill alone cannot reach the non-text contrast floor.
    const separator = {
      ...props,
      key: 'separator',
      fill: 'none',
      stroke: tokens['ki-chart-bg'],
      strokeWidth: weight,
      pointerEvents: 'none',
    };
    delete separator.onPress;
    return (
      <G key={props.key}>
        {createElement(Geometry, { ...props, key: 'outline' }, children)}
        {createElement(Geometry, separator)}
      </G>
    );
  }
  if (line) {
    return (
      <G key={props.key}>
        {createElement(Geometry, {
          ...props,
          key: 'outline',
          stroke: outline,
          strokeWidth: weight + 2 * hairline,
        })}
        {createElement(Geometry, { ...props, key: 'series' }, children)}
      </G>
    );
  }
  return createElement(Geometry, props, children);
}
