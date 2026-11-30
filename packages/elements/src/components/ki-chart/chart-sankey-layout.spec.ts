import { describe, expect, it } from 'vitest';
import { layoutSankey, sankeyGraph } from './chart-sankey-layout';

const nodes = [
  { id: 'a', label: 'Intake', column: 0 },
  { id: 'b', label: 'Resolved', column: 1 },
  { id: 'c', label: 'Other', column: 1 },
];
const links = [
  { source: 'a', target: 'b', value: 75 },
  { source: 'a', target: 'c', value: 25 },
];

function layout(inputNodes: typeof nodes, inputLinks: typeof links, width: number, height: number) {
  const graph = sankeyGraph(inputNodes, inputLinks);
  return graph && { ...layoutSankey(graph, width, height), total: graph.total * graph.divisor };
}

describe('Sankey layout', () => {
  it('fits columns and packs proportional bands at both ends', () => {
    const result = layout(nodes, links, 400, 200);
    expect(result?.total).toBe(100);
    expect(result?.nodes.map(({ value }) => value)).toEqual([100, 75, 25]);
    const [first, second] = result?.links ?? [];
    expect(first?.width).toBeCloseTo((second?.width ?? 0) * 3);
    expect(first?.to[0]).toBeGreaterThan(first?.from[0] ?? 0);
    expect((first?.from[1] ?? 0) + (first?.width ?? 0)).toBeCloseTo(second?.from[1] ?? NaN);
    for (const node of result?.nodes ?? []) {
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.y + node.height).toBeLessThanOrEqual(200);
    }
    expect(layout(nodes, links, 400, 200)).toEqual(result);
  });

  it('handles sparse columns and includes each source in the total', () => {
    const result = layout(
      [
        ...nodes,
        { id: 'd', label: 'Second intake', column: 2 },
        { id: 'e', label: 'End', column: 9 },
      ],
      [...links, { source: 'd', target: 'e', value: 50 }],
      400,
      200,
    );
    expect(result?.total).toBe(150);
    expect(result?.nodes.at(-1)?.x).toBeGreaterThan(result?.nodes[2]?.x ?? 0);
  });

  it('rejects duplicate IDs, missing endpoints, backward links and invalid volumes', () => {
    expect(layout([...nodes, ...nodes], links, 400, 200)).toBeUndefined();
    for (const link of [
      { source: 'a', target: 'missing', value: 1 },
      { source: 'b', target: 'a', value: 1 },
      { source: 'b', target: 'c', value: 1 },
      { source: 'a', target: 'b', value: Infinity },
      { source: 'a', target: 'b', value: 0 },
    ]) {
      expect(layout(nodes, [link], 400, 200)).toBeUndefined();
    }
  });
});

it('keeps an isolated node inspectable at zero flow in its own column', () => {
  const [a, b, isolated] = nodes;
  if (!a || !b || !isolated) throw new Error('Missing fixture nodes');
  const result = layout([a, b, { ...isolated, column: 2 }], links.slice(0, 1), 400, 200);
  expect(result?.nodes.at(-1)).toMatchObject({ id: 'c', value: 0, size: 0, last: true });
  expect(result?.nodes.at(-1)?.height).toBeGreaterThan(0);
  expect(result?.links).toHaveLength(1);
});

it('counts additional inflow at an intermediate node in the original total', () => {
  const [a, b, c] = nodes;
  if (!a || !b || !c) throw new Error('Missing fixture nodes');
  const result = layout(
    [a, b, { ...c, column: 2 }],
    [
      { source: 'a', target: 'b', value: 100 },
      { source: 'b', target: 'c', value: 200 },
    ],
    400,
    200,
  );
  expect(result?.total).toBe(200);
});
