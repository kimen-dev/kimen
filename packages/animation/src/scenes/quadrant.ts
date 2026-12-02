import type { SceneField } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface QuadrantData {
  readonly x: string;
  readonly y: string;
  readonly quadrants: readonly string[];
  readonly items: readonly string[];
  readonly placements: readonly number[];
}

const text = (pattern: string): SceneField => ({
  kind: 'text',
  min: 1,
  max: 60,
  nonblank: true,
  required: true,
  target: { pattern, slot: 'text' },
});
const quadrants = [
  [218, 68],
  [448, 68],
  [218, 286],
  [448, 286],
] as const;
const authored = [
  [
    [150, 112],
    [220, 142],
  ],
  [
    [450, 98],
    [500, 140],
  ],
  [[170, 236]],
  [[470, 250]],
] as const;

export const definition: SceneDefinition<QuadrantData> = {
  descriptor: {
    id: 'quadrant',
    name: '2×2 matrix',
    family: 'compare-and-compose',
    question: 'Where does each option fall on two criteria?',
    use: 'To place items into four groups defined by two axes and their intersection.',
    avoid: 'Use ranking for one criterion or relationship for exact numeric positions.',
    fields: {
      x: text('lx'),
      y: text('ly'),
      quadrants: { kind: 'list', min: 4, max: 4, required: true, item: text('q{i}') },
      items: { kind: 'list', min: 2, max: 6, required: true, item: text('t{i}') },
      placements: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { kind: 'integer', enum: [0, 1, 2, 3] },
      },
    },
    rules: [
      {
        kind: 'list-length-offset',
        source: 'items',
        path: 'placements',
        offset: 0,
        code: 'placement-count',
        message: 'must contain one quadrant index per item',
      },
    ],
    parts: [
      { pattern: 'ax' },
      { pattern: 'dv' },
      { pattern: 'dh' },
      { pattern: 'lx' },
      { pattern: 'ly' },
      { pattern: 'q{i}', list: 'quadrants' },
      { pattern: 'd{i}', list: 'items' },
      { pattern: 't{i}', list: 'items' },
    ],
    schedule: {
      profile: {
        duration: 8.2,
        steps: [
          [0, 'Read the two axes.'],
          [1.8, 'Four quadrants help separate the choices.'],
          [3.8, 'Each item lands in its place.'],
          [6, 'Consider the top-left quadrant first.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.line({ id: 'ax', d: 'M100 40V300H570', arrow: true, hidden: true });
    stage.text({
      id: 'lx',
      x: 570,
      y: 322,
      text: data.x,
      size: 13,
      weight: 500,
      width: 225,
      ink: 'ink-muted',
      anchor: 'end',
      hidden: true,
    });
    stage.text({
      id: 'ly',
      x: 110,
      y: 34,
      text: data.y,
      size: 13,
      weight: 500,
      width: 225,
      ink: 'ink-muted',
      anchor: 'start',
      hidden: true,
    });
    stage.line({ id: 'dv', d: 'M335 52V292', weight: 1.25, dashed: true, hidden: true });
    stage.line({ id: 'dh', d: 'M108 172H562', weight: 1.25, dashed: true, hidden: true });
    const headers = data.quadrants.map((title, index) => {
      const id = `q${String(index)}`;
      const [x, y] = quadrants[index] ?? quadrants[0];
      stage.text({
        id,
        x,
        y,
        text: title,
        size: 14,
        width: 205,
        weight: 600,
        ink: 'ink-muted',
        hidden: true,
      });
      return id;
    });
    const occupied = [0, 0, 0, 0];
    const selected = ['q0'];
    data.items.forEach((text, index) => {
      const placement = data.placements[index] ?? 0;
      const rank = occupied[placement] ?? 0;
      occupied[placement] = rank + 1;
      const slots = authored[placement] ?? authored[0];
      const count = data.placements.filter((region) => region === placement).length;
      const slot = count <= slots.length ? slots[rank] : undefined;
      const [x, y] = slot ?? [
        placement % 2 === 0 ? 132 : 355,
        (placement < 2 ? 83 : 190) + 16 * rank,
      ];
      const ids = [`d${String(index)}`, `t${String(index)}`] as const;
      const width = (x < 335 ? 331 : 616) - (x + 13);
      stage.dot({ id: ids[0], x, y, radius: 7, hidden: true });
      stage.text({
        id: ids[1],
        x: x + 13,
        y: y + 5,
        text,
        size: 13,
        weight: 500,
        width,
        fitWithin: {
          contains: ({ x: left, width: extent }) => left > x + 7 && left + extent <= x + 13 + width,
        },
        anchor: 'start',
        hidden: true,
      });
      stage.move(0, ids, { x: 335 - x, y: 172 - y, duration: 0 });
      const entrance = 3.9 + index * 0.18;
      stage.appear(entrance, ids, { rise: 0, duration: 0.2 });
      stage.move(entrance, ids, { x: 0, y: 0, duration: 0.8 });
      if (x < 335 && y < 172) selected.push(...ids);
    });
    stage.draw(0.2, 'ax', { duration: 1 });
    stage.appear(0.9, ['lx', 'ly'], { rise: 0 });
    stage.draw(1.9, ['dv', 'dh'], { duration: 0.6 });
    stage.appear(2.4, headers, { stagger: 0.12, rise: 0 });
    stage.highlight(6.1, selected);
    stage.focus(6.1, [...selected, 'ax', 'dv', 'dh', 'lx', 'ly']);
  },
};
