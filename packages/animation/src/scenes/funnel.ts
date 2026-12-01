import type { Schedule } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface FunnelStage {
  readonly label: string;
  readonly value: number;
}

interface FunnelData {
  readonly stages: readonly FunnelStage[];
  readonly drops: readonly string[];
  readonly note?: string;
}

const label = { kind: 'text', min: 1, max: 60, nonblank: true, required: true } as const;
const part = (prefix: string, index: number) => `${prefix}${String(index)}`;

function timing(duration: number, starts: readonly number[]): Schedule {
  return {
    duration,
    steps: starts.map((time, index) => [
      time,
      index === 0
        ? 'The first group enters the funnel.'
        : index === starts.length - 1
          ? 'Compare the largest loss in absolute terms.'
          : 'See how many remain.',
    ]),
  };
}

export const definition: SceneDefinition<FunnelData> = {
  descriptor: {
    id: 'funnel',
    name: 'Funnel',
    family: 'mechanisms',
    question: 'Where is it lost along the way?',
    use: 'To show how many remain at each successive stage and where the largest loss occurs.',
    avoid: 'For unordered shares or for flows that split and join.',
    fields: {
      stages: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: {
          kind: 'object',
          fields: {
            label: { ...label, target: { pattern: 't{i}', slot: 'text' } },
            value: {
              kind: 'number',
              min: 0,
              required: true,
              target: { pattern: 'v{i}', slot: 'number' },
            },
          },
        },
      },
      drops: {
        kind: 'list',
        min: 1,
        max: 5,
        required: true,
        item: { ...label, target: { pattern: 'l{i}', slot: 'text' } },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      ...['t{i}', 'b{i}', 'v{i}'].map((pattern) => ({ pattern, list: 'stages' })),
      { pattern: 'l{i}', list: 'drops' },
      { pattern: 'note' },
      { pattern: 'loss' },
    ],
    rules: [
      {
        kind: 'list-length-offset',
        path: 'drops',
        source: 'stages',
        offset: -1,
        code: 'drop-count',
        message: 'needs one drop label between each pair of stages',
      },
      {
        kind: 'nonincreasing',
        path: 'stages',
        source: 'value',
        code: 'stage-order',
        message: 'must not exceed the previous stage count',
      },
    ],
    schedule: {
      list: 'stages',
      profiles: {
        2: timing(6, [0, 2, 4]),
        3: timing(7.4, [0, 1.8, 3.6, 5.4]),
        4: {
          duration: 9.2,
          steps: [
            [0, 'Ten thousand visits come in at the top.'],
            [1.8, '2,400 sign up...'],
            [3.6, '...900 become active...'],
            [5.4, '...and 180 pay.'],
            [7.2, 'The biggest loss, in people, is the first step.'],
          ],
        },
        5: timing(10.4, [0, 1.7, 3.4, 5.1, 6.8, 8.5]),
        6: timing(10.8, [0, 1.7, 3.4, 5.1, 6.8, 8.9]),
      },
    },
  },
  build(stage, data, schedule) {
    const total = data.stages[0]?.value ?? 0;
    const count = data.stages.length;
    const stride = Math.min(70, 260 / (count - 1));
    const height = count <= 4 ? 40 : stride - 24;
    let largest = 0;
    let loss = -1;
    data.stages.forEach(({ label, value }, index) => {
      const y = 50 + index * stride;
      const width = total === 0 ? 4 : Math.max(4, (value / total) * 380);
      const textY = y + height / 2 + 6;
      const drop = data.drops[index];
      const next = data.stages[index + 1];
      const text = part('t', index);
      const bar = part('b', index);
      const number = part('v', index);
      stage.text({
        id: text,
        x: 28,
        y: textY,
        text: label,
        width: 130,
        height: 25,
        size: 16,
        anchor: 'start',
        hidden: true,
      });
      stage.rect({
        id: bar,
        x: 360 - width / 2,
        y,
        width,
        height,
        radius: 5,
        tokenRadius: true,
        hidden: true,
      });
      stage.num({
        id: number,
        x: 612,
        y: textY,
        width: 62,
        height: 24,
        value: 0,
        size: 16,
        weight: 600,
        fractional: !Number.isInteger(value),
        anchor: 'end',
        hidden: true,
      });
      if (drop !== undefined && next) {
        stage.text({
          id: part('l', index),
          x: 520,
          y: y + height + 20,
          text: drop,
          width: 100,
          height: 20,
          size: 13,
          anchor: 'start',
          ink: 'ink-muted',
          hidden: true,
        });
        if (value - next.value > loss) {
          loss = value - next.value;
          largest = index;
        }
      }
    });

    if (data.note?.trim()) {
      stage.onHud(() => {
        stage.text({
          id: 'note',
          x: 626,
          y: 348,
          text: data.note ?? '',
          width: 440,
          size: 12,
          weight: 450,
          anchor: 'end',
          ink: 'ink-subtle',
        });
      });
    }
    const closing = schedule.steps.length - 1;
    data.stages.forEach(({ value }, index) => {
      const shared = index >= closing && count === 6;
      const start = schedule.steps[Math.min(index, closing - 1)]?.[0] ?? 0;
      const time = start + (shared ? 1.05 : index === 0 ? 0.2 : 0.1);
      const bar = part('b', index);
      stage.appear(time, part('t', index), { rise: 0 });
      stage.resize(0, bar, 0, { duration: 0, axis: 'x' });
      stage.appear(time, bar, { rise: 0, duration: 0 });
      stage.resize(time, bar, 1, { duration: 0.8, axis: 'x' });
      stage.count(time, part('v', index), value, { duration: 0.8 });
      if (index) stage.appear(time + 0.4, part('l', index - 1), { rise: 0 });
    });
    const summary = schedule.steps[closing]?.[0] ?? 0;
    const from = data.stages[largest];
    const to = data.stages[largest + 1];
    if (from && to) {
      const top = 50 + largest * stride + height / 2;
      stage.line({
        id: 'loss',
        d: `M624 ${String(top)}H632V${String(top + stride)}H624`,
        hidden: true,
      });
      stage.draw(summary + 0.1, 'loss');
      stage.describe(summary + 0.1, `${from.label} → ${to.label} (${data.drops[largest] ?? ''})`);
    }
    stage.highlight(summary + 0.1, [part('l', largest), part('b', largest + 1)]);
  },
};
