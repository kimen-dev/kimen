import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface FlowData {
  readonly start: string;
  readonly decision: string;
  readonly yes: readonly string[];
  readonly fix: string;
  readonly yesLabel: string;
  readonly noLabel: string;
}

const label = { kind: 'text', min: 1, max: 60, nonblank: true, required: true } as const;
const row = 177;

function yesLayout(count: number) {
  const width = count === 2 ? 112 : 76;
  return Array.from({ length: count }, (_, index) => {
    const wraps = index >= 3;
    return {
      id: index === 0 ? 'r' : index === count - 1 ? 'f' : `y${String(index - 1)}`,
      x: count === 2 ? 340 + index * 156 : 340 + (wraps ? 5 - index : index) * 96,
      y: wraps ? 62 : row,
      width,
    };
  });
}

export const definition: SceneDefinition<FlowData> = {
  descriptor: {
    id: 'flow',
    name: 'Flow with decisions',
    family: 'mechanisms',
    question: 'What happens in each case?',
    use: 'To show one yes/no decision, a path forward, and a correction that returns to the start.',
    avoid: 'For a sequence with no decisions or a system with several states.',
    fields: {
      start: { ...label, target: { pattern: 'o', slot: 'label' } },
      decision: { ...label, target: { pattern: 'd', slot: 'label' } },
      yes: { kind: 'list', min: 2, max: 6, item: label, required: true },
      fix: { ...label, target: { pattern: 'c', slot: 'label' } },
      yesLabel: { ...label, target: { pattern: 'ys', slot: 'text' } },
      noLabel: { ...label, target: { pattern: 'no', slot: 'text' } },
    },
    parts: [
      ...[
        'o',
        'd',
        'r',
        'f',
        'c',
        'a1',
        'a2',
        'a3',
        'a4',
        'a5',
        'ys',
        'no',
        'p1',
        'pn',
        'py',
        'tk',
      ].map((pattern) => ({ pattern })),
      { pattern: 'y{i}', list: 'yes', offset: -2 },
      { pattern: 'ya{i}', list: 'yes', offset: -2 },
    ],
    schedule: {
      profile: {
        duration: 9.4,
        steps: [
          [0, 'A flow with one decision.'],
          [2.2, 'The pull request reaches the decision: do the tests pass?'],
          [4, 'If not, it gets fixed and starts again.'],
          [6.6, 'When they pass, it goes to review and gets merged.'],
        ],
      },
    },
  },
  build(stage, data) {
    const yes = yesLayout(data.yes.length);
    stage.box({
      id: 'o',
      x: 24,
      y: 152,
      width: 112,
      height: 50,
      label: data.start,
      labelScale: 15 / 16,
      hidden: true,
    });
    stage.diamond({
      id: 'd',
      x: 238,
      y: row,
      halfWidth: 62,
      halfHeight: 44,
      label: data.decision,
      labelScale: 14 / 16,
      hidden: true,
    });
    for (const [index, node] of yes.entries()) {
      stage.box({
        id: node.id,
        x: node.x,
        y: node.y - 25,
        width: node.width,
        height: 50,
        label: data.yes[index] ?? '',
        ...(captureTextLayout ? { sourcePath: `data.yes[${String(index)}]` } : {}),
        labelScale: 15 / 16,
        hidden: true,
      });
    }
    stage.box({
      id: 'c',
      x: 182,
      y: 268,
      width: 112,
      height: 44,
      label: data.fix,
      labelScale: 15 / 16,
      hidden: true,
    });

    const forward = ['a2'];
    stage.line({ id: 'a1', d: 'M136 177H176', arrow: true, hidden: true });
    stage.line({ id: 'a2', d: 'M300 177H340', arrow: true, hidden: true });
    let route = 'M174 177';
    for (const [index, node] of yes.entries()) {
      const next = yes[index + 1];
      if (!next) break;
      const right = node.x + node.width;
      const id = index === 0 ? 'a3' : `ya${String(index - 1)}`;
      const d =
        node.y !== next.y
          ? `M${String(right)} ${String(node.y)}H620V${String(next.y)}H${String(next.x + next.width)}`
          : node.y === row
            ? `M${String(right)} ${String(row)}H${String(next.x)}`
            : `M${String(node.x)} ${String(node.y)}H${String(next.x + next.width)}`;
      stage.line({ id, d, arrow: true, hidden: true });
      forward.push(id);
      if (node.y !== next.y) route += `H620V${String(next.y)}`;
    }
    const last = yes.at(-1);
    route += `H${String(data.yes.length === 2 ? 556 : (last?.x ?? 0) + (last?.width ?? 0) / 2)}`;
    stage.line({ id: 'a4', d: 'M238 221V268', arrow: true, hidden: true });
    stage.line({ id: 'a5', d: 'M182 290H80V202', arrow: true, hidden: true });
    stage.text({
      id: 'ys',
      x: 320,
      y: 166,
      text: data.yesLabel,
      width: 38,
      size: 13,
      ink: 'ink-muted',
      hidden: true,
    });
    stage.text({
      id: 'no',
      x: 248,
      y: 250,
      text: data.noLabel,
      width: 180,
      size: 13,
      anchor: 'start',
      ink: 'ink-muted',
      hidden: true,
    });
    stage.path({ id: 'p1', d: 'M80 177H174' });
    stage.path({ id: 'pn', d: 'M174 177H238V290H80V177' });
    stage.path({ id: 'py', d: route });
    stage.token({ id: 'tk' });

    const retry = ['a4', 'a5', 'c', 'no'];
    stage.appear(0.2, ['o', 'd', ...yes.map(({ id }) => id), 'c'], { stagger: 0.12 });
    stage.draw(0.9, ['a1', ...forward, 'a4', 'a5'], {
      stagger: yes.length > 4 ? 0.1 : 0.12,
      duration: 0.45,
    });
    stage.appear(1.4, ['ys', 'no'], { rise: 0 });
    stage.place(2.2, 'tk', 80, row);
    stage.travel(2.3, 'tk', 'p1', { duration: 1 });
    stage.highlight(3.2, 'd');
    stage.unhl(4.1, 'd');
    stage.highlight(4.1, retry);
    stage.focus(4.1, ['o', 'd', 'a1', 'tk', ...retry]);
    stage.travel(4.2, 'tk', 'pn', { duration: 1.7 });
    stage.travel(6, 'tk', 'p1', { duration: 0.5 });
    stage.unfocus(6.7);
    stage.unhl(6.7, retry);
    stage.highlight(6.7, [...forward, 'ys']);
    stage.travel(6.8, 'tk', 'py', { duration: 1.6, fade: true });
    stage.highlight(8.3, 'f');
  },
};
