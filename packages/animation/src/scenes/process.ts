import type { SceneDefinition } from '../engine/stage.js';
import type { Schedule } from '../contracts/scene-definition.js';

interface Item {
  readonly label: string;
  readonly note?: string;
  readonly index?: string;
}

export interface ProcessData {
  readonly items: readonly Item[];
}

const opening = 'The process starts at the first stage.';
const transfer = 'The marker moves to the next stage.';
const closing = 'The process reaches the final stage.';

function timing(duration: number, starts: readonly number[]): Schedule {
  return {
    duration,
    steps: starts.map((time, index) => [
      time,
      index === 0 ? opening : index === starts.length - 1 ? closing : transfer,
    ]),
  };
}

export function processLayout(count: number): {
  readonly width: number;
  readonly starts: readonly number[];
  readonly centers: readonly number[];
} {
  const gap = count <= 4 ? 30 : 20;
  const width = count <= 4 ? 124 : (586 - (count - 1) * gap) / count;
  const left = 321 - (width * count + gap * (count - 1)) / 2;
  const starts = Array.from({ length: count }, (_, index) => left + index * (width + gap));
  return { width, starts, centers: starts.map((x) => x + width / 2) };
}

const horizontal = (from: number, to: number, y: number) =>
  `M${String(from)} ${String(y)}H${String(to)}`;
const seconds = (value: number) => Math.round(value * 1000) / 1000;

export const definition: SceneDefinition<ProcessData> = {
  descriptor: {
    id: 'process',
    name: 'Process',
    family: 'mechanisms',
    question: 'How does it work, step by step?',
    use: 'To explain an ordered pipeline, recipe or build.',
    avoid: 'For branching, concurrent or cyclic relationships.',
    fields: {
      items: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: {
          kind: 'object',
          fields: {
            label: {
              kind: 'text',
              required: true,
              min: 1,
              max: 60,
              nonblank: true,
              target: { pattern: 'b{i}', slot: 'label' },
            },
            note: { kind: 'text', max: 60, target: { pattern: 'b{i}', slot: 'note' } },
            index: { kind: 'text', max: 60, target: { pattern: 'n{i}', slot: 'text' } },
          },
        },
      },
    },
    parts: [
      { pattern: 'b{i}', list: 'items' },
      { pattern: 'n{i}', list: 'items' },
      { pattern: 'a{i}', list: 'items', offset: -1 },
      { pattern: 'h{i}', list: 'items', offset: -1 },
      { pattern: 'rail' },
      { pattern: 'tk' },
    ],
    schedule: {
      list: 'items',
      profiles: {
        2: timing(6, [0, 2.2, 4.2]),
        3: timing(7.5, [0, 2.2, 3.9, 5.7]),
        4: timing(9.2, [0, 2.2, 3.9, 5.6, 7.4]),
        5: timing(10.1, [0, 2, 3.6, 5.2, 6.8, 8.4]),
        6: timing(11, [0, 1.8, 3.3, 4.8, 6.3, 7.8, 9.3]),
      },
    },
  },
  build(stage, data, schedule) {
    const count = data.items.length;
    const { width, starts, centers } = processLayout(count);
    const nodeIds: string[] = [];
    const arrowIds: string[] = [];
    data.items.forEach((item, index) => {
      const suffix = String(index);
      const note = item.note?.trim() ? item.note : undefined;
      const x = starts[index] ?? 0;
      const center = centers[index] ?? 0;
      const box = `b${suffix}`;
      const label = `n${suffix}`;
      stage.box({
        id: box,
        x,
        y: 148,
        width,
        height: 64,
        label: item.label,
        ...(note === undefined ? {} : { note }),
        hidden: true,
      });
      stage.text({
        id: label,
        x: center,
        y: 134,
        text: item.index ?? stage.numberLabel(index + 1),
        width,
        size: 13,
        ink: 'ink-subtle',
        hidden: true,
      });
      nodeIds.push(box, label);
    });
    starts.slice(1).forEach((next, index) => {
      const suffix = String(index);
      const arrow = `a${suffix}`;
      stage.line({
        id: arrow,
        arrow: true,
        hidden: true,
        d: horizontal((starts[index] ?? 0) + width, next, 180),
      });
      stage.path({
        id: `h${suffix}`,
        d: horizontal(centers[index] ?? 0, centers[index + 1] ?? 0, 244),
      });
      arrowIds.push(arrow);
    });
    const first = centers[0] ?? 0;
    stage.line({
      id: 'rail',
      d: horizontal(first, centers.at(-1) ?? first, 244),
      weight: 2,
      hidden: true,
    });
    stage.token({ id: 'tk' });
    stage.appear(0.2, nodeIds, { stagger: count <= 4 ? 0.1 : 0.08 });
    stage.draw(0.9, arrowIds, { stagger: count <= 4 ? 0.15 : 0.08, duration: 0.45 });
    stage.draw(1.2, 'rail', { duration: 0.5 });
    stage.place(1.5, 'tk', first, 244);
    stage.highlight(1.5, 'b0', { duration: count === 6 ? 0.299 : 0.4 });
    schedule.steps.slice(1, -1).forEach(([start], index) => {
      const t = seconds(start + 0.1);
      const end = schedule.steps[index + 2]?.[0] ?? schedule.duration;
      stage.travel(t, 'tk', `h${String(index)}`, { duration: 1.1 });
      stage.place(seconds(t + 1.1), 'tk', centers[index + 1] ?? first, 244);
      stage.unhl(seconds(t + 0.3), `b${String(index)}`);
      stage.highlight(seconds(t + 0.8), `b${String(index + 1)}`, {
        duration: Math.min(0.4, seconds(end - t - 0.801)),
      });
    });
  },
};
