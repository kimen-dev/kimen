import { isSvgNode, type SvgChild } from '#kimen-shared/chart-svg';
import { createElement, type ComponentType, type ReactNode } from 'react';
import { Circle, G, Line, Path, Polygon, Rect, Text } from 'react-native-svg';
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

export function paintChartSvg(
  child: SvgChild,
  tokens: NativeTokens,
  typography: NativeTypography,
  activate: (index: number) => void,
  key = 0,
  dim = false,
): ReactNode {
  if (!isSvgNode(child)) {
    if (Array.isArray(child))
      return (child as readonly SvgChild[]).map((node, index) =>
        paintChartSvg(node, tokens, typography, activate, index, dim),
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
  const axis = has('axis') || has('crosshair');
  const grid = has('grid');
  const total = has('total');
  const label = child.tag === 'text';
  const face = total ? typography['heading-1'] : typography['caption-1'];
  const props = {
    ...Object.fromEntries(
      Object.entries(geometry).filter(([name]) => name !== 'data-series' && name !== 'direction'),
    ),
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
          fontSize: face.fontSize,
          fontFamily: face.fontFamily,
          textAnchor,
          alignmentBaseline,
          fill: tokens[total ? 'ki-chart-fg' : 'ki-chart-label'],
        }
      : {}),
    ...(label || fill === undefined
      ? {}
      : { fill: dim && filled ? 'none' : chartInk(fill, tokens) }),
    ...(has('fixed-dot') ? { r: tokens['ki-chart-dot-size'] / 2 } : {}),
    ...(line ? { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } : {}),
    ...(has('radar-ring') || has('cell-pattern') ? { fill: 'none' } : {}),
    ...(has('area') ? { opacity: tokens['ki-chart-area-opacity'] } : {}),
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
      : has('point-active') ||
          has('flow-active') ||
          has('crosshair') ||
          filled ||
          has('cell-pattern')
        ? outline
        : grid
          ? tokens['ki-chart-grid']
          : axis
            ? tokens['ki-chart-axis']
            : has('reference')
              ? tokens['ki-chart-fg']
              : chartInk(stroke, tokens),
    strokeWidth: has('flow-hit')
      ? tokens['ki-control-size-touch']
      : line || has('point-active') || has('flow-active')
        ? weight
        : filled || grid || axis || has('reference') || has('cell-pattern') || has('flow')
          ? hairline
          : strokeWidth,
    strokeDasharray:
      has('reference') || has('crosshair') ? tokens['ki-chart-swatch-radius'] : strokeDasharray,
  };
  const Geometry = Component as ComponentType<typeof props>;
  const children = child.children.map((node, index) =>
    paintChartSvg(node, tokens, typography, activate, index, dim || has('dim')),
  );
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
