import type { SceneDefinition } from '../engine/stage.js';

interface ExponentialData {
  readonly linear: string;
  readonly compound: string;
  readonly day: string;
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;
const days = [0.3, 1.7, 2.6, 3.9, 4.8, 5.9, 6.8];
const last = days.length - 1;
const linearCell = (i: number) => `l${String(i)}`;
const compoundCell = (i: number) => `r${String(i)}`;

export const definition: SceneDefinition<ExponentialData> = {
  descriptor: {
    id: 'exponential',
    name: 'Exponential growth',
    family: 'time-and-change',
    question: 'Why does it get out of hand so fast?',
    use: 'To compare growth by adding one and growth by doubling.',
    avoid: 'For a single series or when neither process compounds.',
    fields: {
      linear: { ...text, target: { pattern: 'tl', slot: 'text' } },
      compound: { ...text, target: { pattern: 'tr', slot: 'text' } },
      day: { ...text, template: '{n}', target: { pattern: 'day', slot: 'number' } },
    },
    parts: [
      'tl',
      'tr',
      'nl',
      'nr',
      'day',
      ...days.map((_, index) => linearCell(index)),
      ...Array.from({ length: 2 ** last }, (_, index) => compoundCell(index)),
    ].map((pattern) => ({ pattern })),
    schedule: {
      profile: {
        duration: 8.4,
        steps: [
          [0, 'Two ways to grow, both starting at 1.'],
          [1.6, 'At first they look alike: 2 and 2, 3 and 4.'],
          [3.8, 'But doubling speeds up: 5 against 16.'],
          [5.8, 'On day 6: 7 against 64.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.text({ id: 'tl', x: 180, y: 62, text: data.linear, width: 248, size: 15, hidden: true });
    stage.text({
      id: 'tr',
      x: 460,
      y: 62,
      text: data.compound,
      width: 248,
      size: 15,
      hidden: true,
    });
    for (let i = 0; i < 2 ** last; i++) {
      const offset = (i % 8) * 22;
      const y = 84 + Math.floor(i / 8) * 22;
      stage.rect({
        id: compoundCell(i),
        x: 372 + offset,
        y,
        width: 18,
        height: 18,
        radius: 3,
        ink: 'accent',
        hidden: true,
      });
      if (i <= last)
        stage.rect({
          id: linearCell(i),
          x: 92 + offset,
          y,
          width: 18,
          height: 18,
          radius: 3,
          hidden: true,
        });
    }
    stage.num({
      id: 'nl',
      x: 180,
      y: 300,
      value: 0,
      size: 28,
      weight: 500,
      family: 'display',
      hidden: true,
    });
    stage.num({
      id: 'nr',
      x: 460,
      y: 300,
      value: 0,
      size: 28,
      weight: 500,
      family: 'display',
      hidden: true,
    });
    stage.num({
      id: 'day',
      x: 320,
      y: 336,
      value: 0,
      size: 14,
      width: 600,
      template: data.day,
      watchPartTypography: true,
      repeatNumber: true,
      ink: 'ink-muted',
      hidden: true,
    });
    stage.appear(0.1, ['tl', 'tr'], { rise: 0 });
    stage.highlight(0, 'nr', { duration: 0 });
    days.forEach((time, day) => {
      const compound = 2 ** day;
      const previous = day === 0 ? 0 : compound / 2;
      stage.appear(time, linearCell(day), { rise: 0, duration: 0.25 });
      const cells = Array.from({ length: compound - previous }, (_, i) =>
        compoundCell(i + previous),
      );
      stage.appear(time, cells, { rise: 0, duration: 0.2, stagger: 0.5 / cells.length });
      stage
        .count(time, 'nl', day + 1, { duration: 0.3 })
        .count(time, 'nr', compound, { duration: 0.5 });
      stage.count(time, 'day', day, { duration: 0.01 });
    });
  },
};
