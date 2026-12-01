import type { Schedule } from '../contracts/scene-definition.js';
import { layout } from '../engine/layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface ChecklistData {
  readonly title: string;
  readonly items: readonly string[];
}

function timing(duration: number, starts: readonly number[], paired = false): Schedule {
  return {
    duration,
    steps: starts.map((time, index) => [
      time,
      index === 0
        ? 'Here is what we covered.'
        : paired && index === starts.length - 1
          ? 'These are the last two takeaways.'
          : 'Here is the next takeaway.',
    ]),
  };
}

export const definition: SceneDefinition<ChecklistData> = {
  descriptor: {
    id: 'checklist',
    name: 'Checklist and summary',
    family: 'ideas',
    question: 'What have we covered?',
    use: 'To recap several ideas and check each item as it is said.',
    avoid: 'For one takeaway or a sequence of actions to perform.',
    fields: {
      title: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'h', slot: 'text' },
      },
      items: {
        kind: 'list',
        required: true,
        min: 2,
        max: 6,
        item: {
          kind: 'text',
          min: 1,
          max: 60,
          nonblank: true,
          target: { pattern: 't{i}', slot: 'text' },
        },
      },
    },
    parts: [
      { pattern: 'h' },
      { pattern: 't{i}', list: 'items' },
      { pattern: 'c{i}', list: 'items' },
      { pattern: 'k{i}', list: 'items' },
    ],
    schedule: {
      list: 'items',
      profiles: {
        2: timing(6, [0, 2, 4]),
        3: timing(7.6, [0, 1.8, 3.6, 5.4]),
        4: {
          duration: 8.4,
          steps: [
            [0, 'Summary: what we have seen.'],
            [1.6, 'Questions pick the scene.'],
            [3.2, 'Each scene moves in steps.'],
            [4.8, 'One clock for the web and for video.'],
            [6.4, 'And AI describes; Kimen draws.'],
          ],
        },
        5: timing(10.2, [0, 1.6, 3.2, 4.8, 6.4, 8]),
        6: timing(10.8, [0, 1.8, 3.6, 5.4, 7.2, 9], true),
      },
    },
  },
  build(stage, data, schedule) {
    layout.text(stage, {
      id: 'h',
      x: 120,
      y: 72,
      text: data.title,
      size: 32,
      weight: 500,
      family: 'display',
      align: 'left',
      width: 460,
      height: 44,
      fit: 'shrink',
      hidden: true,
    });
    const stride = Math.min(50, 206 / (data.items.length - 1));
    data.items.forEach((text, index) => {
      const y = 126 + index * stride;
      const suffix = String(index);
      const box = `c${suffix}`;
      const tick = `k${suffix}`;
      const label = `t${suffix}`;
      layout.box(stage, { id: box, x: 120, y: y - 17, width: 24, height: 24, hidden: true });
      layout.line(stage, {
        id: tick,
        d: `M125 ${String(y - 5)}l5 6l9 -11`,
        weight: 3,
        hidden: true,
      });
      layout.text(stage, {
        id: label,
        x: 160,
        y: y + 1,
        text,
        size: 19,
        weight: 450,
        align: 'left',
        width: 420,
        height: 28,
        fit: 'shrink',
        hidden: true,
      });
    });

    stage.appear(0.2, 'h');
    data.items.forEach((_, index) => {
      const suffix = String(index);
      const start = schedule.steps[index + 1]?.[0];
      const time = start === undefined ? (schedule.steps.at(-1)?.[0] ?? 0) + 0.89 : start + 0.1;
      const tickTime = time + (data.items.length === 6 && index >= 4 ? 0.32 : 0.5);
      stage.appear(time, [`c${suffix}`, `t${suffix}`], { stagger: 0.1 });
      stage.draw(tickTime, `k${suffix}`, { duration: 0.4 });
      stage.highlight(tickTime, [`c${suffix}`, `k${suffix}`]);
      if (index > 0) {
        const previous = String(index - 1);
        stage.unhl(time, [`c${previous}`, `k${previous}`], { duration: 0.25 });
      }
    });
  },
};
