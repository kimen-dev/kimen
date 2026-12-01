import type { SceneDefinition } from '../engine/stage.js';

interface TrendData {
  readonly x: string;
  readonly y: string;
  readonly event: string;
  readonly gap: string;
  readonly note?: string;
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;
const values = [120, 128, 135, 141, 150, 182, 214, 240, 262, 281, 297, 310];
const x = (index: number) => 80 + index * 42;
const y = (value: number) => 300 - value * 0.75;

export const definition: SceneDefinition<TrendData> = {
  descriptor: {
    id: 'trend',
    name: 'Trend',
    family: 'time-and-change',
    question: 'How does it evolve over time?',
    use: 'To illustrate how a change in one series compares with its earlier trend.',
    avoid: 'For two observations or dated events without values.',
    fields: {
      x: { ...text, target: { pattern: 'lx', slot: 'text' } },
      y: { ...text, target: { pattern: 'ly', slot: 'text' } },
      event: { ...text, target: { pattern: 'co', slot: 'text' } },
      gap: { ...text, target: { pattern: 'gt', slot: 'text' } },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      'ax',
      'lx',
      'ly',
      'ln',
      'ref',
      'co',
      'co-l',
      'gap',
      'gt',
      'note',
      ...values.map((_, index) => `d${String(index)}`),
    ].map((pattern) => ({ pattern })),
    schedule: {
      profile: {
        duration: 9.4,
        steps: [
          [0, 'Active users, week by week.'],
          [3, 'In week 5 the new version ships...'],
          [5, '...and the curve changes slope.'],
          [7, 'The gap to the old trend is the launch’s effect.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.line({ id: 'ax', d: 'M70 40V300H600', weight: 1.25, hidden: true });
    stage.text({
      id: 'lx',
      x: 600,
      y: 322,
      text: data.x,
      size: 13,
      width: 280,
      ink: 'ink-muted',
      anchor: 'end',
      hidden: true,
    });
    stage.text({
      id: 'ly',
      x: 80,
      y: 50,
      text: data.y,
      size: 13,
      width: 280,
      ink: 'ink-muted',
      anchor: 'start',
      hidden: true,
    });
    stage.line({
      id: 'ln',
      d: `M${values.map((value, i) => `${String(x(i))} ${String(y(value))}`).join('L')}`,
      ink: 'mark',
      weight: 2.5,
      hidden: true,
    });
    const dots = values.map((value, index) => {
      const id = `d${String(index)}`;
      stage.dot({ id, x: x(index), y: y(value), radius: 4, hidden: true });
      return id;
    });
    stage.line({
      id: 'ref',
      d: `M${String(x(4))} ${String(y(150))}L${String(x(11))} ${String(y(202.5))}`,
      dashed: true,
      hidden: true,
    });
    stage.line({ id: 'co-l', d: `M${String(x(4))} ${String(y(150) - 10)}V112`, hidden: true });
    stage.text({
      id: 'co',
      x: x(4),
      y: 104,
      text: data.event,
      size: 15,
      width: 250,
      ink: 'ink-muted',
      hidden: true,
    });
    stage.line({
      id: 'gap',
      d: `M${String(x(11) + 14)} ${String(y(202.5))}V${String(y(310))}`,
      weight: 2.5,
      hidden: true,
    });
    stage.text({
      id: 'gt',
      x: x(11) + 22,
      y: (y(202.5) + y(310)) / 2 + 5,
      text: data.gap,
      size: 13,
      width: 66,
      anchor: 'start',
      hidden: true,
    });
    if (data.note)
      stage.text({
        id: 'note',
        x: 626,
        y: 348,
        text: data.note,
        width: 360,
        size: 12,
        weight: 450,
        ink: 'ink-subtle',
        anchor: 'end',
      });
    stage.draw(0.2, 'ax', { duration: 0.7 }).appear(0.5, ['lx', 'ly'], { rise: 0 });
    stage
      .draw(0.7, 'ln', { duration: 2.2 })
      .appear(0.7, dots, { stagger: 0.18, rise: 0, duration: 0.3 });
    stage
      .highlight(3.1, ['d4', 'co', 'co-l'])
      .draw(3.1, 'co-l', { duration: 0.45 })
      .appear(3.35, 'co', { duration: 0.4, rise: 0 });
    stage.draw(5.1, 'ref', { duration: 1 });
    stage.unhl(7.1, ['d4', 'co', 'co-l'], { duration: 0 });
    stage.highlight(7.1, ['gap', 'gt'], { duration: 0 });
    stage.draw(7.1, 'gap', { duration: 0.6 }).appear(7.5, 'gt', { rise: 0 });
  },
};
