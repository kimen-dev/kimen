import type { Schedule } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface StackData {
  readonly layers: readonly { label: string; note?: string }[];
}

const lines = [
  'An app is organized in layers.',
  'Pulled apart, each one shows what it does.',
  'A request goes down, layer by layer...',
  '...and the response comes back up the same way.',
] as const;
function timing(duration: number, starts: readonly [number, number, number, number]): Schedule {
  return { duration, steps: lines.map((line, index) => [starts[index] ?? 0, line]) };
}

export const definition: SceneDefinition<StackData> = {
  descriptor: {
    id: 'stack',
    name: 'Stack of layers',
    family: 'things-and-quantities',
    question: 'How is it organized, from top to bottom?',
    use: 'To show dependent layers and follow a request down and its response back up.',
    avoid: 'For unordered peers (Network) or a sequence in time (Process).',
    fields: {
      layers: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: {
          kind: 'object',
          fields: {
            label: {
              kind: 'text',
              min: 1,
              max: 60,
              nonblank: true,
              required: true,
              target: { pattern: 'l{i}', slot: 'label' },
            },
            note: { kind: 'text', max: 60, target: { pattern: 'd{i}', slot: 'text' } },
          },
        },
      },
    },
    parts: [
      { pattern: 'l{i}', list: 'layers' },
      { pattern: 'd{i}', list: 'layers' },
      { pattern: 'tk' },
    ],
    schedule: {
      list: 'layers',
      profiles: {
        2: timing(8.6, [0, 2, 4, 6.2]),
        3: timing(9, [0, 2.1, 4.2, 6.6]),
        4: timing(9.4, [0, 2.2, 4.4, 6.9]),
        5: timing(9.8, [0, 2.2, 4.4, 7]),
        6: timing(10.4, [0, 2.2, 4.6, 7.4]),
      },
    },
  },
  build(stage, data, schedule) {
    const count = data.layers.length;
    const height = Math.min(40, 200 / count);
    const pitch = Math.min(54, 280 / count);
    const top = 170 - (height * count) / 2;
    const openTop = 52 + ((54 - pitch) * (count - 1)) / 2;
    const layerIds = data.layers.map((_, index) => `l${String(index)}`);
    const noteIds: string[] = [];
    data.layers.forEach(({ label }, index) => {
      const id = `l${String(index)}`;
      stage.box({
        id,
        x: 170,
        y: top + index * height,
        width: 300,
        height,
        radius: 6,
        label,
        labelSize: 15,
        hidden: true,
      });
    });
    data.layers.forEach(({ note }, index) => {
      if (!note?.trim()) return;
      const id = `d${String(index)}`;
      stage.text({
        id,
        x: 404,
        y: openTop + index * pitch + height / 2 + 5,
        text: note,
        width: 216,
        height: 34,
        lines: 2,
        size: 15,
        weight: 500,
        ink: 'ink-muted',
        anchor: 'start',
        hidden: true,
      });
      noteIds.push(id);
    });
    const first = openTop + height / 2;
    const last = first + (count - 1) * pitch;
    stage.path({ id: 'p', d: `M104 ${String(first - 46)}V${String(last)}` });
    stage.token({ id: 'tk' });
    stage.appear(0.2, [...layerIds].reverse(), { stagger: 0.14 });
    const open = schedule.steps[1]?.[0] ?? 2.2;
    layerIds.forEach((id, index) => {
      stage.move(open + 0.1, id, {
        x: -90,
        y: openTop - top + index * (pitch - height),
        duration: 0.9,
      });
    });
    stage.appear(open + 0.8, noteIds, { stagger: 0.1, rise: 0 });
    const down = schedule.steps[2]?.[0] ?? 4.4;
    const up = schedule.steps[3]?.[0] ?? 7;
    const distance = last - (first - 46);
    const layerStart = (index: number) => (46 + index * pitch - height / 2) / distance;
    const highlight = layerIds.map((target, index) => ({
      target,
      from: layerStart(index),
      ...(index < count - 1 ? { to: layerStart(index + 1) } : {}),
    }));
    stage.travel(down + 0.1, 'tk', 'p', { duration: up - down - 0.4, highlight });
    stage.travel(up + 0.1, 'tk', 'p', {
      duration: schedule.duration - up - 0.9,
      reverse: true,
      highlight: highlight.map((part, index) => (index === 0 ? { ...part, from: 0 } : part)),
    });
  },
};
