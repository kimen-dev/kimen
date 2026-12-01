import { layout } from '../engine/layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface TermData {
  readonly term: string;
  readonly definition: readonly string[];
  readonly examples: readonly string[];
  readonly points: readonly string[];
  readonly near: string;
  readonly note?: string;
}

const timing = {
  duration: 8.8,
  steps: [
    [0, 'Embedding.'],
    [1.6, 'A list of numbers that stands for the meaning of a text.'],
    [4.2, 'Texts with similar meaning get similar numbers...'],
    [6.4, '...and end up close together in space.'],
  ],
} as const;

const points = [
  { x: 410, y: 228, align: 'left', width: 158 },
  { x: 452, y: 254, align: 'left', width: 134 },
  { x: 560, y: 306, align: 'right', width: 142 },
  { x: 578, y: 202, align: 'right', width: 155 },
  { x: 374, y: 284, align: 'left', width: 182 },
  { x: 587, y: 277, align: 'right', width: 154 },
] as const;

export const definition: SceneDefinition<TermData> = {
  descriptor: {
    id: 'term',
    name: 'Term',
    family: 'ideas',
    question: 'What does this word mean?',
    use: 'To define a term and show examples and how they relate.',
    avoid: 'For a comparison with an everyday idea or an ordered process.',
    fields: {
      term: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 't', slot: 'text' },
      },
      definition: {
        kind: 'list',
        required: true,
        min: 2,
        max: 2,
        item: { kind: 'text', min: 1, max: 60, nonblank: true },
      },
      examples: {
        kind: 'list',
        required: true,
        min: 2,
        max: 6,
        item: {
          kind: 'text',
          min: 1,
          max: 60,
          nonblank: true,
          target: { pattern: 'v{i}', slot: 'text' },
        },
      },
      points: {
        kind: 'list',
        required: true,
        min: 2,
        max: 6,
        item: {
          kind: 'text',
          min: 1,
          max: 60,
          nonblank: true,
          target: { pattern: 'pl{i}', slot: 'text' },
        },
      },
      near: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'ck', slot: 'text' },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    rules: [
      {
        kind: 'list-length-offset',
        path: 'points',
        source: 'examples',
        offset: 0,
        code: 'point-count',
        message: 'must have one point label per example',
      },
    ],
    parts: [
      { pattern: 't' },
      { pattern: 'd1' },
      { pattern: 'd2' },
      { pattern: 'fr' },
      { pattern: 'v{i}', list: 'examples' },
      { pattern: 'p{i}', list: 'points' },
      { pattern: 'pl{i}', list: 'points' },
      { pattern: 'lk' },
      { pattern: 'ck' },
      { pattern: 'note' },
    ],
    schedule: {
      list: 'examples',
      profiles: { 2: timing, 3: timing, 4: timing, 5: timing, 6: timing },
    },
  },
  build(stage, data) {
    layout.text(stage, {
      id: 't',
      x: 40,
      y: 82,
      text: data.term,
      family: 'display',
      size: 46,
      weight: 500,
      align: 'left',
      width: 500,
      height: 62,
      fit: 'shrink',
      hidden: true,
    });
    data.definition.forEach((text, i) => {
      layout.text(stage, {
        id: `d${String(i + 1)}`,
        x: 40,
        y: 124 + i * 26,
        text,
        size: 19,
        weight: 450,
        align: 'left',
        width: 560,
        height: 24,
        fit: 'shrink',
        words: true,
        hidden: true,
      });
    });

    const examples = data.examples.map((text, i) => {
      const id = `v${String(i)}`;
      const y = data.examples.length <= 3 ? ([232, 258, 310][i] ?? 310) : 207 + i * 23;
      layout.text(stage, {
        id,
        x: 40,
        y,
        text,
        family: 'mono',
        size: 13,
        weight: 450,
        align: 'left',
        width: 285,
        height: 20,
        fit: 'shrink',
        ink: i < 2 ? 'ink' : 'ink-muted',
        hidden: true,
      });
      return id;
    });

    layout.box(stage, {
      id: 'fr',
      x: 344,
      y: 184,
      width: 266,
      height: 150,
      surface: 'node-muted',
      hidden: true,
    });
    const plotParts = data.points.flatMap((text, i) => {
      const position = points[i];
      if (!position) throw new RangeError('Point exceeds the supported count');
      const { x, y, align, width } = position;
      const dot = `p${String(i)}`;
      const label = `pl${String(i)}`;
      stage.dot({ id: dot, x, y, radius: 6, hidden: true });
      layout.text(stage, {
        id: label,
        x: x + (align === 'right' ? -12 : 12),
        y: y + 5,
        text,
        size: 14,
        align,
        width,
        height: 16,
        fit: 'shrink',
        hidden: true,
      });
      return [dot, label];
    });
    layout.line(stage, { id: 'lk', d: 'M416 232L446 250', weight: 2, hidden: true });
    layout.text(stage, {
      id: 'ck',
      x: 404,
      y: 266,
      text: data.near,
      size: 13,
      align: 'right',
      width: 54,
      height: 16,
      fit: 'shrink',
      hidden: true,
    });
    if (data.note?.trim()) {
      stage.onHud(() => {
        layout.text(stage, {
          id: 'note',
          x: 626,
          y: 348,
          text: data.note ?? '',
          size: 12,
          weight: 450,
          align: 'right',
          width: 350,
          height: 20,
          fit: 'shrink',
          ink: 'ink-muted',
        });
      });
    }

    stage.appear(0.2, 't');
    stage.write(1.7, 'd1', { duration: 1.2 }).write(2.9, 'd2', { duration: 1 });
    stage.appear(4.3, examples, { stagger: data.examples.length <= 3 ? 0.35 : 0.15, rise: 0 });
    stage.highlight(5.4, ['v0', 'v1'], { duration: 0.4 }).unhl(6.4, ['v0', 'v1']);
    stage.appear(6.5, ['fr', ...plotParts], { stagger: 0.08, rise: 0 });
    stage.draw(7.4, 'lk', { duration: 0.4 }).highlight(7.4, ['p0', 'p1', 'lk', 'ck']);
    stage.appear(7.6, 'ck', { rise: 0 });
  },
};
