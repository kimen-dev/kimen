import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

export interface NetworkData {
  readonly nodes: readonly string[];
}

const positions = {
  g: [86, 180],
  u: [270, 78],
  p: [270, 282],
  i: [460, 78],
  pa: [460, 282],
  db: [572, 180],
} as const;
const routeEdges = ['eg2', 'e3'] as const;
const edges = [
  ['eg1', 'g', 'u', 60, -10, -60, 18],
  ['eg2', 'g', 'p', 60, 10, -60, -18],
  ['e3', 'p', 'pa', 60, 0, -60, 0],
  ['e4', 'p', 'i', 48, -22, -48, 22],
  ['e5', 'u', 'i', 60, 0, -60, 0],
  ['e6', 'i', 'db', 52, 22, -24, -22],
  ['e7', 'pa', 'db', 52, -22, -24, 22],
  ['direct', 'g', 'pa', 60, 0, -60, 0],
] as const;
type Node = keyof typeof positions;
type Point = readonly [number, number];

const profile = {
  duration: 9.6,
  steps: [
    [0, 'Six connected services.'],
    [2.4, 'A request comes in through the gateway and crosses the network.'],
    [5, 'If Payments fails...'],
    [6.6, '...the failure spreads to whoever depends on it.'],
  ],
} as const;
const shorter = {
  ...profile,
  steps: [
    [0, 'These services are connected.'],
    [2.4, 'A request follows the entry route.'],
    [5, 'A service on that route fails.'],
    [6.6, 'The failure travels back through its dependencies.'],
  ],
} as const;

export const definition: SceneDefinition<NetworkData> = {
  descriptor: {
    id: 'network',
    name: 'Network',
    family: 'mechanisms',
    question: 'How is it connected, and what happens if one part fails?',
    use: 'To follow a request through connected services and show a failure spreading.',
    avoid: 'For a strict hierarchy or a sequence of steps.',
    fields: {
      nodes: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { kind: 'text', required: true, min: 1, max: 60, nonblank: true },
      },
    },
    parts: [
      ...Object.keys(positions).map((pattern) => ({ pattern })),
      ...edges.map(([pattern]) => ({ pattern })),
      ...['g', 'p', 'pa'].map((node) => ({ pattern: `${node}-failure` })),
    ],
    schedule: {
      list: 'nodes',
      profiles: { 2: shorter, 3: shorter, 4: shorter, 5: shorter, 6: profile },
    },
  },
  build(stage, data) {
    const count = data.nodes.length;
    const roles: Node[] = ['g'];
    if (count >= 4) roles.push('u');
    if (count >= 3) roles.push('p');
    if (count >= 5) roles.push('i');
    roles.push('pa');
    if (count === 6) roles.push('db');
    const centers: Record<Node, Point> = {
      ...positions,
      ...(count === 2 ? { g: [140, 180], pa: [500, 180] } : {}),
      ...(count > 2 && count < 6 ? { pa: [550, 282] } : {}),
    };
    const affected = count === 2 ? ['direct'] : routeEdges;
    const connectors: string[] = [];
    const endpoints = new Map<string, readonly Point[]>();
    for (const [id, from, to, dx, dy, ex, ey] of edges) {
      if (!roles.includes(from) || !roles.includes(to) || (id === 'direct' && count !== 2))
        continue;
      const [x, y] = centers[from];
      const [x2, y2] = centers[to];
      const start = [x + dx, y + dy] as const;
      const end = [x2 + ex, y2 + ey] as const;
      const d =
        start[1] === end[1]
          ? `M${start.join(' ')}H${String(end[0])}`
          : `M${start.join(' ')}L${end.join(' ')}`;
      stage.line({ id, d, hidden: true });
      endpoints.set(id, [start, end]);
      connectors.push(id);
    }
    roles.forEach((id, i) => {
      const [x, y] = centers[id];
      const label = data.nodes[i];
      if (label !== undefined)
        stage.box({
          id,
          x: x - 60,
          y: y - 22,
          width: 120,
          height: 44,
          label,
          ...(captureTextLayout ? { sourcePath: `data.nodes[${String(i)}]` } : {}),
          labelSize: 14,
          hidden: true,
        });
    });

    const route: Node[] = count === 2 ? ['g', 'pa'] : ['g', 'p', 'pa'];
    const request = [centers.g, ...affected.flatMap((id) => endpoints.get(id) ?? []), centers.pa]
      .map((point, i) => `${i === 0 ? 'M' : 'L'}${point.join(' ')}`)
      .join('');
    stage.path({ id: 'rq', d: request });
    for (const id of route) {
      const [x, y] = centers[id];
      stage.text({
        id: `${id}-failure`,
        x: x + 49,
        y: y - 26,
        width: 20,
        size: 18,
        text: '×',
        halo: true,
        hidden: true,
      });
    }
    stage.appear(0.2, roles, { stagger: 0.12 });
    stage.draw(1, connectors, { stagger: 0.08, duration: 0.5 });
    stage.highlight(2.5, affected, { duration: 0.3 });
    stage.stream(2.6, 'rq', {
      duration: 2.4,
      count: 4,
      period: 1.4,
      radius: 4.5,
      continuous: true,
    });
    stage.unhl(5, affected);
    const fail = (t: number, id: Node) => {
      stage.bad(t, id, { duration: 0.5 });
      stage.appear(t, `${id}-failure`, { rise: 0, duration: 0.4 });
      stage.bad(t, `${id}-failure`, { duration: 0.4 });
    };
    fail(5.1, 'pa');
    if (count === 2) stage.bad(6.7, 'direct');
    else {
      stage.bad(6.7, 'e3');
      fail(7, 'p');
      stage.bad(7.3, 'eg2');
    }
    fail(7.6, 'g');
  },
};
