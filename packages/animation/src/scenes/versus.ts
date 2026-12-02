import type { SceneField, Schedule } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface VersusData {
  readonly left: string;
  readonly right: string;
  readonly rows: readonly { criterion: string; left: string; right: string }[];
}

const text = (pattern: string, slot: 'label' | 'text'): SceneField => ({
  kind: 'text',
  required: true,
  min: 1,
  max: 60,
  nonblank: true,
  target: { pattern, slot },
});

function schedule(duration: number, starts: readonly number[], lines: readonly string[]): Schedule {
  return {
    duration,
    steps: starts.map((start, index) => [start, lines[index] ?? 'Compare the next criteria.']),
  };
}

const opening = 'Meet the two options.';
const closing = 'Choose according to the criteria that matter.';
const expanded = schedule(
  11,
  [0, 1.6, 3.55, 5.5, 7.45, 9.4],
  [
    opening,
    'Compare the first criterion.',
    'Compare the second criterion.',
    'Compare the next criteria.',
    'Compare the remaining criteria.',
    closing,
  ],
);

export const definition: SceneDefinition<VersusData> = {
  descriptor: {
    id: 'versus',
    name: 'Versus',
    family: 'compare-and-compose',
    question: 'How do these two differ?',
    use: 'To compare two options side by side against shared criteria.',
    avoid: 'Use ranking for more than two options or before-after for two states of one subject.',
    fields: {
      left: text('hr', 'label'),
      right: text('hg', 'label'),
      rows: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: {
          kind: 'object',
          fields: {
            criterion: text('l{i}', 'text'),
            left: text('r{i}', 'label'),
            right: text('g{i}', 'label'),
          },
        },
      },
    },
    parts: [
      { pattern: 'hr' },
      { pattern: 'hg' },
      { pattern: 'l{i}', list: 'rows' },
      { pattern: 'r{i}', list: 'rows' },
      { pattern: 'g{i}', list: 'rows' },
    ],
    schedule: {
      list: 'rows',
      profiles: {
        2: schedule(
          8.6,
          [0, 1.8, 4.2, 6.6],
          [opening, 'Compare the first criterion.', 'Compare the second criterion.', closing],
        ),
        3: schedule(
          11,
          [0, 1.8, 4.2, 6.6, 9],
          [
            'Two ways to ask a server for data.',
            'Drawing a view often needs several REST requests or one GraphQL request.',
            'In REST the server sets the response shape. In GraphQL the client does.',
            'HTTP caching is direct in REST and takes more work in GraphQL.',
            closing,
          ],
        ),
        4: expanded,
        5: expanded,
        6: expanded,
      },
    },
  },
  build(stage, data, timing) {
    const count = data.rows.length;
    const pitch = Math.min(70, 260 / count);
    const height = Math.min(52, pitch - 7);
    stage.box({
      id: 'hr',
      x: 240,
      y: 28,
      width: 180,
      height: 42,
      label: data.left,
      labelSize: 18,
      fill: 'node-muted',
      hidden: true,
    });
    stage.box({
      id: 'hg',
      x: 436,
      y: 28,
      width: 180,
      height: 42,
      label: data.right,
      labelSize: 18,
      fill: 'node-muted',
      hidden: true,
    });
    stage.appear(0.2, ['hr', 'hg'], { stagger: 0.15 });
    data.rows.forEach((row, index) => {
      const suffix = String(index);
      const y = 92 + index * pitch;
      const ids = [`l${suffix}`, `r${suffix}`, `g${suffix}`] as const;
      stage.text({
        id: ids[0],
        x: 28,
        y: y + height / 2 + 5,
        text: row.criterion,
        size: 16,
        weight: 500,
        width: 195,
        anchor: 'start',
        hidden: true,
      });
      stage.box({
        id: ids[1],
        x: 240,
        y,
        width: 180,
        height,
        label: row.left,
        labelSize: 16,
        labelWeight: 500,
        hidden: true,
      });
      stage.box({
        id: ids[2],
        x: 436,
        y,
        width: 180,
        height,
        label: row.right,
        labelSize: 16,
        labelWeight: 500,
        hidden: true,
      });
      const beat =
        count === 6 && index >= 2 ? 3 + Math.floor((index - 2) / 2) : Math.min(index + 1, 4);
      const secondInBeat =
        (count === 5 && index === 4) || (count === 6 && index > 2 && index % 2 === 1);
      const start = timing.steps[beat]?.[0] ?? 0;
      stage.appear(start + (secondInBeat ? 0.75 : 0.1), ids, { stagger: count <= 3 ? 0.2 : 0.12 });
    });
    stage.highlight((timing.steps.at(-1)?.[0] ?? 0) + 0.1, ['g0', `r${String(count - 1)}`], {
      stagger: 0.3,
    });
  },
};
