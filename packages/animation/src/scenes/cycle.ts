import type { SceneDefinition } from '../engine/stage.js';

interface CycleData {
  readonly stages: readonly string[];
  readonly metric: string;
  readonly value: number;
  readonly lap: string;
  readonly note?: string;
}

const label = { kind: 'text', min: 1, max: 60, nonblank: true, required: true } as const;
const cx = 290;
const cy = 182;
const radius = 104;

export const definition: SceneDefinition<CycleData> = {
  descriptor: {
    id: 'cycle',
    name: 'Cycle',
    family: 'mechanisms',
    question: 'What keeps repeating, and what improves each lap?',
    use: 'To show a ring of repeated stages and a metric that improves over two laps.',
    avoid: 'For a sequence that ends or for feedback between causes.',
    fields: {
      stages: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { ...label, target: { pattern: 'n{i}', slot: 'label' } },
      },
      metric: { ...label, target: { pattern: 'ml', slot: 'text' } },
      value: {
        kind: 'number',
        min: 0,
        max: 100,
        required: true,
        target: { pattern: 'mv', slot: 'number' },
      },
      lap: { ...label, template: '{n}', target: { pattern: 'lap', slot: 'number' } },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      { pattern: 'n{i}', list: 'stages' },
      ...['ring', 'ml', 'mv', 'lap', 'note', 'tk'].map((pattern) => ({ pattern })),
    ],
    schedule: {
      profile: {
        duration: 10,
        steps: [
          [0, 'Four stages in a ring.'],
          [2.2, 'The model goes round once...'],
          [5.2, '...and again; each lap improves the result.'],
          [8.2, 'The cycle repeats until the result is good enough.'],
        ],
      },
    },
  },
  build(stage, data) {
    const count = data.stages.length;
    const ry = count >= 5 ? 124 : radius;
    const top = cy - ry;
    const bottom = cy + ry;
    const arc = `A${String(radius)} ${String(ry)} 0 0 1 ${String(cx)} `;
    stage.line({
      id: 'ring',
      d: `M${String(cx)} ${String(top)}${arc}${String(bottom)}${arc}${String(top)}`,
      hidden: true,
    });
    const nodes = data.stages.map((label, index) => {
      const angle = (2 * Math.PI * index) / count;
      const x = cx + Math.round(radius * Math.sin(angle));
      const y = cy - Math.round(ry * Math.cos(angle));
      const id = `n${String(index)}`;
      stage.box({
        id,
        x: x - 52,
        y: y - 20,
        width: 104,
        height: 40,
        label,
        labelScale: 15 / 16,
        hidden: true,
      });
      return id;
    });
    stage.text({
      id: 'ml',
      x: 530,
      y: 140,
      text: data.metric,
      width: 160,
      size: 14,
      weight: 500,
      ink: 'ink-muted',
      hidden: true,
    });
    stage.num({
      id: 'mv',
      x: 530,
      y: 196,
      value: Math.max(0, data.value - 15),
      percent: true,
      ...(!Number.isInteger(data.value) ? { significantDigits: 21 } : {}),
      family: 'display',
      size: 48,
      weight: 500,
      width: 156,
      height: 53,
      hidden: true,
    });
    stage.num({
      id: 'lap',
      x: 530,
      y: 228,
      value: 0,
      template: data.lap,
      width: 156,
      height: 23,
      size: 13,
      weight: 500,
      ink: 'ink-muted',
      hidden: true,
    });
    stage.token({ id: 'tk' });
    if (data.note?.trim()) {
      stage.onHud(() => {
        stage.text({
          id: 'note',
          x: 626,
          y: 348,
          text: data.note ?? '',
          anchor: 'end',
          width: 440,
          size: 12,
          weight: 450,
          ink: 'ink-subtle',
        });
      });
    }
    stage.draw(0.2, 'ring', { duration: 1 });
    stage.appear(0.5, nodes, { stagger: 0.12 });
    stage.appear(1.3, ['ml', 'mv', 'lap'], { stagger: 0.1, rise: 0 });
    [2.3, 5.3].forEach((time, lap) => {
      stage.place(time, 'tk', cx, top);
      stage.travel(time, 'tk', 'ring', { duration: 2.6, fade: true });
      stage.count(time, 'lap', lap + 1, { duration: 0.01 });
      const spacing = count === 4 ? 0.62 : 2.48 / count;
      nodes.forEach((id, index) => {
        const start = time + 0.15 + index * spacing;
        stage.highlight(start, id, { duration: 0.2 });
        stage.unhl(start + Math.min(0.5, spacing * 0.8), id, {
          duration: Math.min(0.3, spacing * 0.48),
        });
      });
      stage.count(time + 2.4, 'mv', lap ? data.value : Math.max(0, data.value - 6), {
        duration: 0.49,
      });
    });
    stage.highlight(8.3, 'mv');
  },
};
