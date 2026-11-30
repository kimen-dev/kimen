import { chartLimits } from './chart-contract';
import { linear, magnitudeOf, type Point } from './chart-math';
import type { ChartSankeyLink, ChartSankeyNode } from './chart-types';

interface SankeyNode extends ChartSankeyNode {
  incoming: number;
  outgoing: number;
  size: number;
  value: number | undefined;
}

export interface SankeyGraph {
  columns: SankeyNode[][];
  links: ChartSankeyLink[];
  divisor: number;
  total: number;
}

export function sankeyGraph(
  nodes: readonly ChartSankeyNode[],
  links: readonly ChartSankeyLink[],
): SankeyGraph | undefined {
  if (
    nodes.length < 2 ||
    nodes.length > chartLimits.nodes ||
    !links.length ||
    links.length > chartLimits.links
  )
    return undefined;

  const byId = new Map<string, SankeyNode>();
  for (const node of nodes) {
    if (
      typeof node.id !== 'string' ||
      !node.id.trim() ||
      typeof node.label !== 'string' ||
      !node.label.trim() ||
      byId.has(node.id) ||
      !Number.isSafeInteger(node.column) ||
      node.column < 0
    )
      return undefined;
    byId.set(node.id, { ...node, incoming: 0, outgoing: 0, size: 0, value: undefined });
  }

  const values = links.map((link) => link.value);
  if (values.some((value) => !Number.isFinite(value) || value <= 0)) return undefined;
  const sum = values.reduce((total, value) => total + value, 0);
  const divisor = Number.isFinite(sum) && sum >= 1 ? 1 : magnitudeOf(values);
  const connected = new Set<string>();
  const destinations = new Set<string>();
  for (const link of links) {
    const source = byId.get(link.source);
    const target = byId.get(link.target);
    if (!source || !target || source.column >= target.column) return undefined;
    connected.add(source.id);
    connected.add(target.id);
    destinations.add(target.id);
    source.outgoing += link.value / divisor;
    target.incoming += link.value / divisor;
  }

  const byColumn = new Map<number, SankeyNode[]>();
  let total = 0;
  for (const node of byId.values()) {
    node.size = Math.max(node.incoming, node.outgoing);
    if (!connected.has(node.id)) continue;
    const value = node.size * divisor;
    node.value = Number.isFinite(value) ? value : undefined;
    if (!destinations.has(node.id)) total += node.outgoing;
    const column = byColumn.get(node.column) ?? [];
    column.push(node);
    byColumn.set(node.column, column);
  }
  const columns = [...byColumn].sort(([a], [b]) => a - b).map(([, column]) => column);
  return { columns, links: [...links], divisor, total };
}

interface PlacedNode extends SankeyNode {
  x: number;
  y: number;
  height: number;
  last: boolean;
}

interface PlacedLink {
  link: ChartSankeyLink;
  source: PlacedNode;
  target: PlacedNode;
  from: Point;
  to: Point;
  width: number;
}

const nodeWidth = 10;
const gap = 14;

export function layoutSankey(
  graph: SankeyGraph,
  width: number,
  height: number,
  rtl = false,
): { nodes: PlacedNode[]; links: PlacedLink[]; nodeWidth: number } {
  const { columns, links, divisor } = graph;
  const tall = Math.max(...columns.map((column) => column.length));
  const usableHeight = Math.max(height, tall * (gap + 10));
  const scale = Math.min(
    ...columns.map(
      (column) =>
        (usableHeight - gap * (column.length - 1)) /
        column.reduce((sum, node) => sum + node.size, 0),
    ),
  );
  const inline = Math.max(width, nodeWidth * columns.length);
  const x = linear(
    [0, columns.length - 1],
    rtl ? [inline - nodeWidth, 0] : [0, inline - nodeWidth],
  );
  const nodes = columns.flatMap((column, index) => {
    const sizes = column.map(({ size }) => size * scale);
    const occupied = sizes.reduce((sum, size) => sum + size, 0) + gap * (sizes.length - 1);
    let y = Math.max(0, (usableHeight - occupied) / 2);
    return column.map((node, at) => {
      const height = sizes[at] ?? 0;
      const placed: PlacedNode = {
        ...node,
        x: x(index),
        y,
        height,
        last: index === columns.length - 1,
      };
      y += height + gap;
      return placed;
    });
  });
  const position = new Map(
    nodes.map((node) => [node.id, { node, incoming: node.y, outgoing: node.y }]),
  );
  const sorted = links.flatMap((link) => {
    const from = position.get(link.source);
    const to = position.get(link.target);
    return from && to ? [{ from, to, link }] : [];
  });
  // Thread outlets in target order, then thread inlets in source order.
  sorted.sort(
    (a, b) =>
      a.from.node.column - b.from.node.column ||
      a.from.node.y - b.from.node.y ||
      a.to.node.column - b.to.node.column ||
      a.to.node.y - b.to.node.y,
  );
  const placed: PlacedLink[] = sorted.map(({ from, to, link }) => {
    const width = (link.value / divisor) * scale;
    const result: PlacedLink = {
      link,
      source: from.node,
      target: to.node,
      width,
      from: [from.node.x + (rtl ? 0 : nodeWidth), from.outgoing],
      to: [to.node.x + (rtl ? nodeWidth : 0), to.incoming],
    };
    from.outgoing += width;
    to.incoming += width;
    return result;
  });
  return { nodes, links: placed, nodeWidth };
}
