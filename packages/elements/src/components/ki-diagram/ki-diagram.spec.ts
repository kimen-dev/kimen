import { describe, expect, it } from 'vitest';

import { layoutDiagram } from './diagram-layout';
import { parseDiagram } from './diagram-parser';

function layout(source: string) {
  const result = parseDiagram(source);
  if (!result.ok) throw new Error(`Invalid fixture at line ${String(result.line)}`);
  return layoutDiagram(result.diagram);
}

describe('parseDiagram', () => {
  it('reads named shapes, forward declarations, linked statements and both edge label forms', () => {
    expect(
      parseDiagram(`%% service map
flowchart LR
  A --> B["API | worker"] -- ok --> C{Ready?}
  C -->|retry| A([Start])
  D((End)); E(Rounded)`),
    ).toEqual({
      ok: true,
      diagram: {
        kind: 'graph',
        direction: 'LR',
        nodes: [
          { id: 'A', label: 'Start', shape: 'pill' },
          { id: 'B', label: 'API | worker', shape: 'rect' },
          { id: 'C', label: 'Ready?', shape: 'diamond' },
          { id: 'D', label: 'End', shape: 'circle' },
          { id: 'E', label: 'Rounded', shape: 'rounded' },
        ],
        edges: [
          { from: 'A', to: 'B', label: '' },
          { from: 'B', to: 'C', label: 'ok' },
          { from: 'C', to: 'A', label: 'retry' },
        ],
      },
    });
  });

  it('keeps sequence order, explicit aliases, dashed replies and literal colons', () => {
    expect(
      parseDiagram(`sequenceDiagram
actor C as Customer
C->>S: Open: 123
participant S as Service
S-->>C: Done`),
    ).toMatchObject({
      ok: true,
      diagram: {
        kind: 'sequence',
        participants: [
          { id: 'C', label: 'Customer' },
          { id: 'S', label: 'Service' },
        ],
        messages: [
          { from: 'C', to: 'S', label: 'Open: 123', dashed: false, arrow: true },
          { from: 'S', to: 'C', label: 'Done', dashed: true, arrow: true },
        ],
      },
    });
  });

  it('keeps state start and end distinct and resolves declarations after transitions', () => {
    expect(
      parseDiagram(`stateDiagram-v2
[*] --> a
a --> b: pay
b --> [*]
state "On hold" as a
b: Complete`),
    ).toMatchObject({
      ok: true,
      diagram: {
        direction: 'TD',
        nodes: [
          { shape: 'start' },
          { id: 'a', label: 'On hold' },
          { id: 'b', label: 'Complete' },
          { shape: 'end' },
        ],
        edges: [{ label: '' }, { label: 'pay' }, { label: '' }],
      },
    });
  });

  it('preserves labels as data and accepts prototype-like identifiers', () => {
    expect(
      parseDiagram('flowchart TD\n__proto__["<svg onload=alert(1)>"] --> constructor'),
    ).toMatchObject({
      ok: true,
      diagram: { nodes: [{ label: '<svg onload=alert(1)>' }, { label: 'constructor' }] },
    });
  });

  it.each([
    ['flowchart BT\nA --> B', 1],
    ['flowchart TD\nA --> B\nclick B "https://example.com"', 3],
    ['flowchart LR\nA -->|oops B', 2],
    ['flowchart LR\n%%%%\n A -->#B', 3],
    ['flowchart LR\nA[Content] trailing', 2],
    ['flowchart LR\nA["unfinished]', 2],
    ['sequenceDiagram\n%% note\nloop working', 3],
    ['stateDiagram-v2\nstate Foo {', 2],
    ['stateDiagram-v2\n[*] --> [*]', 2],
    ['%%{ init: {} }%%\nflowchart TD\nA', 1],
    ['flowchart LR\n', 1],
    ['', 1],
  ])('reports the complete statement that cannot be read in %j', (source, line) => {
    expect(parseDiagram(source)).toEqual({ ok: false, line });
  });

  it('bounds source size and graph work', () => {
    expect(parseDiagram('A'.repeat(16_385))).toEqual({ ok: false, line: 0 });
    const nodes = Array.from({ length: 101 }, (_, index) => `N${String(index)}`).join('\n');
    expect(parseDiagram(`flowchart TD\n${nodes}`)).toEqual({ ok: false, line: 102 });
    const messages = Array.from({ length: 151 }, () => 'A->>B: Ping').join('\n');
    expect(parseDiagram(`sequenceDiagram\n${messages}`)).toEqual({ ok: false, line: 152 });
  });
});

describe('layoutDiagram', () => {
  it.each(['TD', 'LR'] as const)(
    'lays branches and return edges out deterministically in %s',
    (dir) => {
      const source = `flowchart ${dir}\nA[Start] --> B{Ready?}\nB -->|Yes| C[Done]\nB -->|No| D[Repair]\nD --> A`;
      const drawing = layout(source);
      expect(drawing).toEqual(layout(source));
      const [start, decision, done, repair] = drawing.nodes;
      if (!start || !decision || !done || !repair) throw new Error('Missing fixture nodes');
      const axis = dir === 'TD' ? 'y' : 'x';
      const cross = dir === 'TD' ? 'x' : 'y';
      expect(start[axis]).toBeLessThan(decision[axis]);
      expect(decision[axis]).toBeLessThan(done[axis]);
      expect(done[axis]).toBe(repair[axis]);
      expect(done[cross]).not.toBe(repair[cross]);
      expect(start.start).toBe(true);
      expect(decision.shape).toBe('diamond');
      expect(drawing.edges[3]?.points.length).toBeGreaterThan(2);
    },
  );

  it('keeps every node and routed point inside the drawing with cycles, skips, and self-edges', () => {
    const drawing = layout('flowchart TD\nA --> B --> C --> A\nA -->|skip| C\nB -->|again| B\nD');
    expect(drawing.nodes).toHaveLength(4);
    expect(drawing.edges).toHaveLength(5);
    for (const { x, y, width, height } of drawing.nodes) {
      expect(x - width / 2).toBeGreaterThan(0);
      expect(y - height / 2).toBeGreaterThan(0);
      expect(x + width / 2).toBeLessThan(drawing.width);
      expect(y + height / 2).toBeLessThan(drawing.height);
    }
    for (const { points } of drawing.edges) {
      for (const { x, y } of points) {
        expect(x).toBeGreaterThan(0);
        expect(y).toBeGreaterThan(0);
        expect(x).toBeLessThan(drawing.width);
        expect(y).toBeLessThan(drawing.height);
      }
    }
  });

  it('lays sequence lanes at distinct positions with forward, reply and self messages', () => {
    const drawing = layout('sequenceDiagram\nA->>B: Start\nB-->>A: Reply\nB->>B: Update state');
    expect(drawing.lifelines).toHaveLength(2);
    expect(drawing.nodes[0]?.x).toBeLessThan(drawing.nodes[1]?.x ?? 0);
    expect(drawing.edges.map(({ dashed }) => dashed)).toEqual([false, true, false]);
    const [request, reply, self] = drawing.edges;
    expect(request?.points[0]?.y).toBeLessThan(reply?.points[0]?.y ?? 0);
    expect(reply?.points[0]?.y).toBeLessThan(self?.points[0]?.y ?? 0);
    expect(self?.points).toHaveLength(4);
  });

  it('wraps long labels without clipping an unbroken word', () => {
    const word = 'W'.repeat(80);
    const drawing = layout(`flowchart LR\nA["${word}"] --> B`);
    const lines = drawing.nodes[0]?.lines ?? [];
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe(word);
  });
});
