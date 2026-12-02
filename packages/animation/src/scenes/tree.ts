import { captureTextLayout } from '../engine/text-layout.js';
import type { Schedule, Step } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

export interface TreeData {
  readonly nodes: readonly string[];
}

const layout = [
  { id: 'html', x: 320, y: 44, parent: 0 },
  { id: 'head', x: 190, y: 114, parent: 0 },
  { id: 'body', x: 450, y: 114, parent: 0 },
  { id: 'title', x: 190, y: 194, parent: 1 },
  { id: 'header', x: 340, y: 194, parent: 2 },
  { id: 'main', x: 450, y: 194, parent: 2 },
  { id: 'footer', x: 560, y: 194, parent: 2 },
  { id: 'article', x: 400, y: 278, parent: 5 },
  { id: 'aside', x: 500, y: 278, parent: 5 },
] as const;

const overview: Step[1] = 'Each level opens only when needed.';
const card = [
  'The root of the document: html.',
  'It opens into two branches: head and body.',
  'body holds header, main and footer.',
  'We step into main: article and aside.',
  overview,
];

function timing(duration: number, starts: readonly number[], says: readonly string[]): Schedule {
  return { duration, steps: starts.map((time, i) => [time, says[i] ?? overview]) };
}

const short = timing(
  6.2,
  [0, 2, 4.2],
  ['The hierarchy starts at the root.', 'The first branches open.', overview],
);
const medium = timing(8, [0, 1.8, 3.8, 6], [card[0] ?? '', card[1] ?? '', card[2] ?? '', overview]);
const deep = timing(9.6, [0, 1.6, 3.4, 5.4, 7.6], card);

export const definition: SceneDefinition<TreeData> = {
  descriptor: {
    id: 'tree',
    name: 'Tree',
    family: 'mechanisms',
    question: 'How does it branch?',
    use: 'To explain a hierarchy by opening one level or branch at a time.',
    avoid: 'For many-to-many connections or flat lists.',
    fields: {
      nodes: {
        kind: 'list',
        min: 2,
        max: 9,
        required: true,
        item: { kind: 'text', required: true, min: 1, max: 60, nonblank: true },
      },
    },
    parts: layout.flatMap(({ id }, index) =>
      index === 0 ? [{ pattern: id }] : [{ pattern: id }, { pattern: `e${id}` }],
    ),
    schedule: {
      list: 'nodes',
      profiles: { 2: short, 3: short, 4: short, 5: medium, 6: medium, 7: medium, 8: deep, 9: deep },
    },
  },
  build(stage, data, schedule) {
    const count = data.nodes.length;
    const nodes = layout.slice(0, count).map((node, i) => ({
      ...node,
      x: count === 2 ? 320 : i === 7 && count === 8 ? 450 : node.x,
    }));
    for (const [i, node] of nodes.entries()) {
      if (i === 0) continue;
      const parent = nodes[node.parent];
      if (!parent) continue;
      stage.line({
        id: `e${node.id}`,
        d: `M${String(parent.x)} ${String(parent.y + 17)}V${String((parent.y + node.y) / 2)}H${String(node.x)}V${String(node.y - 17)}`,
        weight: 1.25,
        hidden: true,
      });
    }
    nodes.forEach(({ id, x, y }, i) => {
      const label = data.nodes[i];
      if (label === undefined) return;
      stage.box({
        id,
        x: x - 46,
        y: y - 17,
        width: 92,
        height: 34,
        label,
        ...(captureTextLayout ? { sourcePath: `data.nodes[${String(i)}]` } : {}),
        labelFamily: 'mono',
        labelSize: 14,
        hidden: true,
      });
    });
    function open(t: number, from: number, through: number) {
      const kids = nodes.slice(from, through).map(({ id }) => id);
      stage.draw(
        t,
        kids.map((id) => `e${id}`),
        { duration: 0.5, stagger: 0.08 },
      );
      stage.appear(t + 0.3, kids, { stagger: 0.1 });
    }
    const branches = schedule.steps[1]?.[0] ?? 2;
    stage.appear(0.2, 'html').highlight(0.4, 'html').unhl(branches, 'html');
    open(branches + 0.1, 1, 3);
    open(branches + 0.9, 3, 4);
    if (count < 5) return;
    const leaves = schedule.steps[2]?.[0] ?? 3.4;
    stage.highlight(leaves + 0.1, 'body');
    open(leaves + 0.2, 4, 7);
    const focus = schedule.steps[3]?.[0] ?? 5.4;
    stage.unhl(focus, 'body');
    if (count < 8) return;
    const offBranch = ['html', 'head', 'title', 'ehead', 'ebody', 'etitle'];
    stage.fade(focus, offBranch, 0, { duration: 0.15 });
    stage.camera(5.5, { x: 466, y: 215, zoom: 1.4, duration: 1.2 });
    stage.highlight(5.6, 'main');
    open(6.1, 7, 9);
    stage.camera(7.7, { x: 320, y: 180, zoom: 1, duration: 1.2 });
    stage.unhl(7.7, 'main');
    stage.fade(8.9, offBranch, 1, { duration: 0.4 });
  },
};
