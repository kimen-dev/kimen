export type NodeShape = 'rect' | 'rounded' | 'pill' | 'circle' | 'diamond' | 'start' | 'end';

export interface DiagramNode {
  id: string;
  label: string;
  shape: NodeShape;
}

interface Connection {
  from: string;
  to: string;
  label: string;
}

export interface Graph {
  kind: 'graph';
  direction: 'TD' | 'LR';
  nodes: DiagramNode[];
  edges: Connection[];
}

export interface Sequence {
  kind: 'sequence';
  participants: { id: string; label: string }[];
  messages: (Connection & { dashed: boolean; arrow: boolean })[];
}

export type Diagram = Graph | Sequence;
type ParseResult = { ok: true; diagram: Diagram } | { ok: false; line: number };

export const MAX_SOURCE = 16_384;
const MAX_NODES = 100;
const MAX_EDGES = 150;
const ID = '[A-Za-z_]\\w*(?:-\\w+)*';
const NODE_ID = new RegExp(`^${ID}`);
const PARTICIPANT = new RegExp(`^(?:participant|actor)\\s+(${ID})(?:\\s+as\\s+(.+))?$`);
const MESSAGE = new RegExp(`^(${ID})\\s*(--?>>?)\\s*(${ID})\\s*:`);
const STATE = new RegExp(`^state\\s+(?:"([^"]+)"\\s+as\\s+)?(${ID})$`);
const STATE_LABEL = new RegExp(`^(${ID})\\s*:`);
const STATE_REF = `(?:${ID}|\\[\\*\\])`;
const TRANSITION = new RegExp(`^(${STATE_REF})\\s*-->\\s*(${STATE_REF})`);

const SHAPES = [
  ['([', '])', 'pill'],
  ['((', '))', 'circle'],
  ['[', ']', 'rect'],
  ['(', ')', 'rounded'],
  ['{', '}', 'diamond'],
] as const;

function delimited(text: string, close: string): { label: string; rest: string } | undefined {
  const input = text.trimStart();
  const quoted = input.startsWith('"');
  const end = input.indexOf(quoted ? '"' : close, quoted ? 1 : 0);
  if (end < 0) return undefined;
  const label = input.slice(quoted ? 1 : 0, end);
  const rest = input.slice(quoted ? end + 1 : end).trimStart();
  if ((!quoted && label.includes('"')) || !rest.startsWith(close)) return undefined;
  return { label: label.trim(), rest: rest.slice(close.length).trimStart() };
}

function flowNode(text: string, nodes: Map<string, DiagramNode>) {
  const id = NODE_ID.exec(text)?.[0];
  if (!id) return undefined;
  const rest = text.slice(id.length).trimStart();
  const shape = SHAPES.find(([open]) => rest.startsWith(open));
  if (shape) {
    const [open, close, kind] = shape;
    const value = delimited(rest.slice(open.length), close);
    if (!value) return undefined;
    nodes.set(id, { id, label: value.label, shape: kind });
    return { id, rest: value.rest };
  }
  if (!nodes.has(id)) nodes.set(id, { id, label: id, shape: 'rect' });
  return { id, rest };
}

function flowArrow(text: string) {
  if (text.startsWith('-->')) {
    const rest = text.slice(3).trimStart();
    return rest.startsWith('|') ? delimited(rest.slice(1), '|') : { label: '', rest };
  }
  if (text.startsWith('-- ')) return delimited(text.slice(3), '-->');
  return undefined;
}

function readFlow(line: string, nodes: Map<string, DiagramNode>, edges: Graph['edges']): boolean {
  let remaining = line;
  while (remaining) {
    let node = flowNode(remaining, nodes);
    if (!node) return false;
    while (node.rest && !node.rest.startsWith(';')) {
      const arrow = flowArrow(node.rest);
      const next = arrow && flowNode(arrow.rest, nodes);
      if (!arrow || !next || edges.length >= MAX_EDGES) return false;
      edges.push({ from: node.id, to: next.id, label: arrow.label });
      node = next;
    }
    remaining = node.rest.slice(1).trimStart();
    if (nodes.size > MAX_NODES) return false;
  }
  return true;
}

function readState(line: string, nodes: Map<string, DiagramNode>, edges: Graph['edges']): boolean {
  const declaration = STATE.exec(line);
  const description = STATE_LABEL.exec(line);
  const id = declaration?.[2] ?? description?.[1];
  const label = description && line.slice(description[0].length).trimStart();
  if (label === '') return false;
  if (id) {
    if (!nodes.has(id) || description || declaration?.[1]) {
      nodes.set(id, { id, label: declaration?.[1] ?? label ?? id, shape: 'rounded' });
    }
    return true;
  }
  const transition = TRANSITION.exec(line);
  const from = transition?.[1];
  const to = transition?.[2];
  if (!transition || !from || !to || (from === '[*]' && to === '[*]')) return false;
  const suffix = line.slice(transition[0].length).trimStart();
  if (suffix && !suffix.startsWith(':')) return false;
  edges.push({
    from: stateRef(from, 'start', nodes),
    to: stateRef(to, 'end', nodes),
    label: suffix.slice(1).trimStart(),
  });
  return true;
}

function stateRef(ref: string, terminal: 'start' | 'end', nodes: Map<string, DiagramNode>): string {
  const id = ref === '[*]' ? `:${terminal}` : ref;
  if (!nodes.has(id)) {
    nodes.set(id, {
      id,
      label: ref === '[*]' ? '' : ref,
      shape: ref === '[*]' ? terminal : 'rounded',
    });
  }
  return id;
}

function readSequence(
  line: string,
  participants: Map<string, string>,
  messages: Sequence['messages'],
): boolean {
  const participant = PARTICIPANT.exec(line);
  if (participant?.[1]) {
    const id = participant[1];
    const label = participant[2];
    if (label || !participants.has(id)) participants.set(id, label ?? id);
    return true;
  }
  const message = MESSAGE.exec(line);
  if (!message) return false;
  const [prefix, from, arrow, to] = message;
  const label = line.slice(prefix.length).trimStart();
  if (!from || !to || !arrow || !label) return false;
  if (!participants.has(from)) participants.set(from, from);
  if (!participants.has(to)) participants.set(to, to);
  messages.push({ from, to, label, dashed: arrow.startsWith('--'), arrow: arrow.endsWith('>>') });
  return true;
}

export function parseDiagram(source: string): ParseResult {
  // A line of zero denotes the overall source limit, before inspecting any syntax.
  if (source.length > MAX_SOURCE) return { ok: false, line: 0 };
  const lines = source.split(/\r\n|[\r\n\u2028\u2029]/u);
  const nodes = new Map<string, DiagramNode>();
  const edges: Graph['edges'] = [];
  const participants = new Map<string, string>();
  const messages: Sequence['messages'] = [];
  let kind: 'TD' | 'LR' | 'state' | 'sequence' | undefined;
  let headerLine = 1;

  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line || (line.startsWith('%%') && !line.startsWith('%%{'))) continue;
    if (!kind) {
      headerLine = index + 1;
      if (/^flowchart\s+TD\s*;?$/.test(line)) kind = 'TD';
      else if (/^flowchart\s+LR\s*;?$/.test(line)) kind = 'LR';
      else if (line === 'stateDiagram-v2') kind = 'state';
      else if (line === 'sequenceDiagram') kind = 'sequence';
      else return { ok: false, line: headerLine };
      continue;
    }
    const valid =
      kind === 'sequence'
        ? readSequence(line, participants, messages)
        : kind === 'state'
          ? readState(line, nodes, edges)
          : readFlow(line, nodes, edges);
    if (
      !valid ||
      nodes.size > MAX_NODES ||
      participants.size > MAX_NODES ||
      edges.length > MAX_EDGES ||
      messages.length > MAX_EDGES
    ) {
      return { ok: false, line: index + 1 };
    }
  }

  if (kind === 'sequence' && participants.size) {
    return {
      ok: true,
      diagram: {
        kind: 'sequence',
        participants: [...participants].map(([id, label]) => ({ id, label })),
        messages,
      },
    };
  }
  if (nodes.size) {
    return {
      ok: true,
      diagram: {
        kind: 'graph',
        direction: kind === 'LR' ? 'LR' : 'TD',
        nodes: [...nodes.values()],
        edges,
      },
    };
  }
  return { ok: false, line: headerLine };
}
