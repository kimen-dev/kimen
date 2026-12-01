import type { SceneField } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface RankingData {
  readonly rows: readonly string[];
  readonly note?: string;
  readonly values?: { before: readonly number[]; after: readonly number[] };
}

const scoreList: SceneField = {
  kind: 'list',
  min: 2,
  max: 5,
  required: true,
  item: { kind: 'integer', min: 0, max: 999_999, target: { pattern: 'v{i}', slot: 'number' } },
};
const order = (scores: readonly number[]) =>
  scores.map((_, index) => index).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0));

export const definition: SceneDefinition<RankingData> = {
  descriptor: {
    id: 'ranking',
    name: 'Ranking',
    family: 'compare-and-compose',
    question: 'Who comes first, and how did the order change?',
    use: 'To show a scoreboard, its updated values and how the rows reorder.',
    avoid:
      'Use versus to compare two options by criteria or part-whole to explain shares of a total.',
    fields: {
      rows: {
        kind: 'list',
        min: 2,
        max: 5,
        required: true,
        item: {
          kind: 'text',
          min: 1,
          max: 60,
          nonblank: true,
          target: { pattern: 'n{i}', slot: 'text' },
        },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
      values: { kind: 'object', fields: { before: scoreList, after: scoreList } },
    },
    rules: ['before', 'after'].map((state) => ({
      kind: 'list-length-offset',
      source: 'rows',
      path: `values.${state}`,
      offset: 0,
      code: 'score-count',
      message: 'must contain one score per row',
    })),
    parts: [
      { pattern: 'n{i}', list: 'rows' },
      { pattern: 'b{i}', list: 'rows' },
      { pattern: 'v{i}', list: 'rows' },
      { pattern: 'note' },
    ],
    schedule: {
      profile: {
        duration: 8.8,
        steps: [
          [0, 'Meet the teams in their starting order.'],
          [2.4, 'A round goes by and the scores change.'],
          [4.6, 'The table reorders by the new scores.'],
          [6.8, 'Follow the row that gained the most places.'],
        ],
      },
    },
  },
  build(stage, data) {
    const count = data.rows.length;
    const before = data.values?.before ?? [42, 38, 33, 30, 25].slice(0, count);
    const after = data.values?.after ?? [45, 41, 33, 48, 34].slice(0, count);
    const initial = order(before);
    const final = order(after);
    const widthPerPoint = 364.8 / Math.max(48, ...before, ...after);
    const pitch = 56;
    let climb = Number.NEGATIVE_INFINITY;
    let climber: readonly string[] = [];
    data.rows.forEach((name, index) => {
      const suffix = String(index);
      const ids = [`n${suffix}`, `b${suffix}`, `v${suffix}`] as const;
      const places = initial.indexOf(index) - final.indexOf(index);
      if (places > climb) {
        climber = ids;
        climb = places;
      }
      const y = 50 + (5 - count) * 28 + initial.indexOf(index) * pitch;
      stage.text({
        id: ids[0],
        x: 36,
        y: y + 23,
        text: name,
        width: 104,
        size: 16,
        weight: 500,
        anchor: 'start',
        hidden: true,
      });
      stage.rect({ id: ids[1], x: 150, y, width: 0, height: 34, markRadius: 1.25, hidden: true });
      stage.num({ id: ids[2], x: 604, y: y + 23, value: 0, size: 16, anchor: 'end', hidden: true });
      const start = 0.3 + index * 0.1;
      stage.appear(start - 0.1, ids[0], { rise: 0 });
      stage.appear(start, ids[1], { rise: 0, duration: 0 });
      stage.morph(
        start,
        ids[1],
        { width: (before[index] ?? 0) * widthPerPoint },
        { duration: 0.9 },
      );
      stage.count(start, ids[2], before[index] ?? 0, { duration: 0.9 });
      stage.morph(2.5, ids[1], { width: (after[index] ?? 0) * widthPerPoint }, { duration: 1 });
      stage.count(2.5, ids[2], after[index] ?? 0, { duration: 1 });
      stage.move(4.7, ids, { x: 0, y: -places * pitch, duration: 1.1 });
    });
    if (data.note?.trim())
      stage.onHud(() => {
        stage.text({
          id: 'note',
          x: 626,
          y: 348,
          text: data.note ?? '',
          width: 450,
          size: 12,
          weight: 450,
          ink: 'ink-subtle',
          anchor: 'end',
        });
      });
    stage.highlight(6.9, climber, { duration: 0.5 });
  },
};
