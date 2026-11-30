import type { Diagram, DiagramNode, Graph, NodeShape, Sequence } from './diagram-parser';

interface Point {
  x: number;
  y: number;
}

interface PositionedNode extends Point {
  id: string;
  shape: NodeShape;
  width: number;
  height: number;
  lines: string[];
  start: boolean;
}

interface PositionedEdge {
  points: Point[];
  label: Point & { lines: string[] };
  dashed: boolean;
  arrow: boolean;
}

export interface DiagramLayout {
  width: number;
  height: number;
  nodes: PositionedNode[];
  edges: PositionedEdge[];
  lifelines: { x: number; top: number; bottom: number }[];
}

// SVG user-space geometry. Measure conservatively so layout requires no DOM or fonts.
const PAD = 22;
const LINE_HEIGHT = 18;
const COLUMN_GAP = 32;

const LABEL_WIDTH = 184;

function glyphWidth(glyph: string): number {
  if (/^[iIl.,'!:|]$/.test(glyph)) return 4;
  if (/^[mwMW@%]$/.test(glyph)) return 13;
  if (/^[!-~]$/.test(glyph)) return 9;
  return 15;
}

function labelMetrics(text: string) {
  const lines: string[] = [];
  let line = '';
  let width = 0;
  let longest = 0;
  const flush = () => {
    lines.push(line);
    longest = Math.max(longest, width);
    line = '';
    width = 0;
  };

  for (const word of text.split(/\s+/).filter(Boolean)) {
    const glyphs = Array.from(word);
    const wordWidth = glyphs.reduce((sum, glyph) => sum + glyphWidth(glyph), 0);
    if (line && width + wordWidth + 4 > LABEL_WIDTH) flush();
    if (line) {
      line += ' ';
      width += 4;
    }
    for (const glyph of glyphs) {
      const advance = glyphWidth(glyph);
      if (width + advance > LABEL_WIDTH) flush();
      width += advance;
      line += glyph;
    }
  }
  if (line) flush();
  return { lines, width: longest, height: lines.length * LINE_HEIGHT };
}

function nodeMetrics(node: DiagramNode) {
  const { lines, width, height } = labelMetrics(node.label);
  let w = Math.max(80, width + 24);
  let h = Math.max(40, height + 16);
  if (node.shape === 'diamond') {
    w = Math.max(76, width * 2 + 20);
    h = Math.max(64, height * 2 + 20);
  } else if (node.shape === 'circle') {
    w = h = Math.max(44, Math.ceil(Math.hypot(width, height)) + 20);
  } else if (node.shape === 'start' || node.shape === 'end') {
    w = h = 20;
  }
  return { id: node.id, shape: node.shape, lines, width: w, height: h };
}

function graphRanks(graph: Graph) {
  const outgoing = new Map(graph.nodes.map(({ id }) => [id, [] as Graph['edges']]));
  const targets = new Set<string>();
  for (const edge of graph.edges) {
    outgoing.get(edge.from)?.push(edge);
    targets.add(edge.to);
  }
  const roots = graph.nodes.filter(({ id }) => !targets.has(id));
  const active = new Set<string>();
  const visited = new Set<string>();
  const ordered: string[] = [];
  const returns = new Set<Graph['edges'][number]>();
  // Rank the acyclic portion. Back edges, including self edges, travel on outer rails.
  function visit(id: string) {
    if (visited.has(id)) return;
    visited.add(id);
    active.add(id);
    for (const edge of outgoing.get(id) ?? []) {
      if (active.has(edge.to)) returns.add(edge);
      else visit(edge.to);
    }
    active.delete(id);
    ordered.push(id);
  }
  for (const { id } of [...roots, ...graph.nodes]) visit(id);
  const ranks = new Map<string, number>();
  for (const id of ordered.reverse()) {
    const next = (ranks.get(id) ?? 0) + 1;
    for (const edge of outgoing.get(id) ?? []) {
      if (!returns.has(edge)) ranks.set(edge.to, Math.max(ranks.get(edge.to) ?? 0, next));
    }
  }
  return { rank: (id: string) => ranks.get(id) ?? 0, first: (roots[0] ?? graph.nodes[0])?.id };
}

function graphLayout(graph: Graph): DiagramLayout {
  const horizontal = graph.direction === 'LR';
  const point = (main: number, cross: number): Point =>
    horizontal ? { x: main, y: cross } : { x: cross, y: main };
  const { rank, first } = graphRanks(graph);
  const layers: {
    nodes: ReturnType<typeof nodeMetrics>[];
    gap: number;
    main: number;
    cross: number;
  }[] = [];
  for (const item of graph.nodes.map(nodeMetrics)) {
    const at = rank(item.id);
    layers[at] ??= { nodes: [], gap: 48, main: 0, cross: 0 };
    const layer = layers[at];
    layer.nodes.push(item);
    layer.main = Math.max(layer.main, horizontal ? item.width : item.height);
    layer.cross += (horizontal ? item.height : item.width) + COLUMN_GAP;
  }
  const labeledEdges = graph.edges.map((edge) => ({
    ...edge,
    ...labelMetrics(edge.label),
  }));
  for (const { from, to, width, height } of labeledEdges) {
    if (rank(to) !== rank(from) + 1) continue;
    const layer = layers[rank(from)];
    if (!layer) continue;
    layer.gap = Math.max(layer.gap, (horizontal ? width : height) + 24);
  }

  // Let multiline labels beside a TD arrow fit between neighboring columns.
  const labelReserve = horizontal ? 0 : Math.max(0, ...labeledEdges.map(({ width }) => width)) / 2;
  const crossSize = Math.max(...layers.map(({ cross }) => cross - COLUMN_GAP));
  const locations = new Map<
    string,
    { main: number; cross: number; span: number; before: number; after: number }
  >();
  const nodes: PositionedNode[] = [];
  let cursor = PAD;
  for (const layer of layers) {
    let cross = PAD + labelReserve + (crossSize - layer.cross + COLUMN_GAP) / 2;
    const main = cursor + layer.main / 2;
    for (const node of layer.nodes) {
      const breadth = horizontal ? node.height : node.width;
      const center = cross + breadth / 2;
      locations.set(node.id, {
        main,
        cross: center,
        span: horizontal ? node.width : node.height,
        before: cursor - 10,
        after: cursor + layer.main + 10,
      });
      nodes.push({
        ...node,
        ...point(main, center),
        start: (node.id === first && node.shape !== 'end') || node.shape === 'start',
      });
      cross += breadth + COLUMN_GAP;
    }
    cursor += layer.main + layer.gap;
  }
  const mainSize = cursor - (layers.at(-1)?.gap ?? 0) + PAD;
  let rail = crossSize + PAD * 2 + labelReserve * 2;
  const pairs = new Map<string, Set<string>>();
  const edges = labeledEdges.map(({ from, to, lines, width, height }): PositionedEdge => {
    // All endpoints came from the same parsed node table.
    const u = locations.get(from);
    const v = locations.get(to);
    if (!u || !v) throw new Error('Invalid graph endpoint');
    const start = point(u.main + u.span / 2, u.cross);
    const end = point(v.main - v.span / 2, v.cross);
    const destinations = pairs.get(from) ?? new Set<string>();
    const adjacent = rank(to) === rank(from) + 1 && !destinations.has(to);
    destinations.add(to);
    pairs.set(from, destinations);
    if (adjacent) {
      const channel = (u.after + v.before) / 2;
      const labelCross =
        u.cross === v.cross
          ? u.cross + (horizontal ? -height / 2 - 5 : width / 2 + 5)
          : (u.cross + v.cross) / 2;
      return {
        points: [start, point(channel, u.cross), point(channel, v.cross), end],
        label: { ...point(channel, labelCross), lines },
        arrow: true,
        dashed: false,
      };
    }
    const track = rail;
    const labelCross = track + (horizontal ? height : width) / 2 + 5;
    rail += Math.max(16, (horizontal ? height : width) + 12);
    return {
      points: [
        start,
        point(u.after, u.cross),
        point(u.after, track),
        point(v.before, track),
        point(v.before, v.cross),
        end,
      ],
      label: { ...point((u.after + v.before) / 2, labelCross), lines },
      arrow: true,
      dashed: false,
    };
  });
  return {
    width: horizontal ? mainSize : rail + PAD,
    height: horizontal ? rail + PAD : mainSize,
    nodes,
    edges,
    lifelines: [],
  };
}

function sequenceLayout(sequence: Sequence): DiagramLayout {
  const messages = sequence.messages.map((message) => ({
    ...message,
    ...labelMetrics(message.label),
  }));
  const laneGap = Math.max(COLUMN_GAP, ...messages.map(({ width }) => width + 16));
  const lanes = new Map<string, number>();
  let x = PAD;
  const nodes = sequence.participants.map(({ id, label }) => {
    const node = nodeMetrics({ id, label, shape: 'rounded' });
    const center = x + node.width / 2;
    x += node.width + laneGap;
    lanes.set(id, center);
    return { ...node, x: center, y: 0, start: false };
  });
  const header = Math.max(...nodes.map(({ height }) => height));
  for (const node of nodes) {
    node.y = PAD + header / 2;
    node.height = header;
  }
  let y = PAD + header;
  let right = x - laneGap;
  const edges = messages.map(
    ({ from, to, arrow, dashed, lines, width, height }): PositionedEdge => {
      const start = lanes.get(from);
      const end = lanes.get(to);
      if (start === undefined || end === undefined) throw new Error('Invalid sequence endpoint');
      y += height + 24;
      const points = [
        { x: start, y },
        { x: end, y },
      ];
      const label = { x: (start + end) / 2, y: y - height / 2 - 6, lines };
      if (start === end) {
        const turn = start + Math.max(24, width + 12);
        label.x = (start + turn) / 2;
        points[1] = { x: turn, y };
        y += 18;
        points.push({ x: turn, y }, { x: end, y });
        right = Math.max(right, turn);
      }
      return { points, label, arrow, dashed };
    },
  );
  const bottom = y + PAD;
  return {
    width: right + PAD,
    height: bottom + PAD,
    nodes,
    edges,
    lifelines: nodes.map(({ x: lane }) => ({ x: lane, top: PAD + header, bottom })),
  };
}

export function layoutDiagram(diagram: Diagram): DiagramLayout {
  return diagram.kind === 'graph' ? graphLayout(diagram) : sequenceLayout(diagram);
}
