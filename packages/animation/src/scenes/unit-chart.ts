import type { SceneDefinition } from '../engine/stage.js';

interface UnitChartData {
  readonly total: number;
  readonly markedCount: number;
  readonly marked: string;
  readonly rest: string;
}

const label = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;

function gridPoint(
  index: number,
  count: number,
  columns: number,
  center: number,
  middle: number,
): readonly [number, number] {
  const rows = Math.ceil(count / columns);
  const gap = Math.min(50, 200 / Math.max(1, rows - 1));
  const row = Math.floor(index / columns);
  const column = index % columns;
  const rowSize = Math.min(columns, count - row * columns);
  return [center + (column - (rowSize - 1) / 2) * 30, middle + (row - (rows - 1) / 2) * gap];
}

export const definition: SceneDefinition<UnitChartData> = {
  descriptor: {
    id: 'unit-chart',
    name: 'Unit chart',
    family: 'things-and-quantities',
    question: 'How many out of how many?',
    use: 'To show a proportion as equal units that can be counted.',
    avoid: 'For very large totals or shares that do not represent individual units.',
    fields: {
      marked: { ...label, target: { pattern: 't1', slot: 'text' } },
      rest: { ...label, target: { pattern: 't2', slot: 'text' } },
      total: { kind: 'integer', required: true, min: 2, max: 40 },
      markedCount: { kind: 'integer', required: true, min: 1, max: 39 },
    },
    rules: [
      {
        kind: 'number-max-offset',
        path: 'markedCount',
        source: 'total',
        offset: -1,
        code: 'marked-count',
        message: 'must be less than data.total',
      },
    ],
    parts: [{ pattern: 't1' }, { pattern: 't2' }],
    schedule: {
      profile: {
        duration: 9,
        steps: [
          [0, 'Picture 40 people.'],
          [2.2, 'One in four picks option A.'],
          [4.4, 'Grouped, they count at a glance: 10.'],
          [6.8, 'Repeating equal units, instead of growing one, lets you count them.'],
        ],
      },
    },
  },
  build(stage, data) {
    const { total, markedCount, marked, rest } = data;
    const columns = Math.min(10, Math.ceil(Math.sqrt(2.5 * total)));
    const ids: string[] = [];
    const selected: string[] = [];
    const rings: string[] = [];
    const left: [string, number, number][] = [];
    const right: [string, number, number][] = [];
    const markedRows = Math.ceil(markedCount / 5);
    const markedMiddle = Math.min(175, 253 - Math.min(100, (markedRows - 1) * 25));
    const markedIndices = new Set(
      Array.from({ length: markedCount }, (_, index) => Math.floor((index * total) / markedCount)),
    );
    for (let index = 0; index < total; index += 1) {
      const id = `p${String(index)}`;
      const [x, y] = gridPoint(index, total, columns, 320, 187);
      stage.person({ id, x, y, silhouette: true, hidden: true });
      ids.push(id);
      if (markedIndices.has(index)) {
        const [toX, toY] = gridPoint(left.length, markedCount, 5, 152, markedMiddle);
        selected.push(id);
        const ring = `mark-ring-${String(index)}`;
        const head = y - 10;
        stage.line({
          id: ring,
          d: `M${String(x - 7.25)} ${String(head)}a7.25 7.25 0 1 0 14.5 0a7.25 7.25 0 1 0 -14.5 0`,
          weight: 1.25,
          hidden: true,
        });
        rings.push(ring);
        left.push([id, toX - x, toY - y]);
      } else {
        const [toX, toY] = gridPoint(right.length, total - markedCount, 6, 443, 162);
        right.push([id, toX - x, toY - y]);
      }
    }
    stage.text({
      id: 't1',
      x: 152,
      y: 292,
      text: marked,
      width: 246,
      height: 26,
      size: 22,
      weight: 600,
      hidden: true,
    });
    stage.text({
      id: 't2',
      x: 443,
      y: 322,
      text: rest,
      width: 280,
      height: 32,
      size: 22,
      weight: 600,
      ink: 'ink-muted',
      hidden: true,
    });
    stage.appear(0.2, ids, { stagger: Math.min(0.1, 0.975 / (total - 1)), rise: 6 });
    const stagger = Math.min(0.07, 1.65 / Math.max(1, markedCount - 1));
    stage.highlight(2.3, selected, { stagger });
    stage.draw(2.3, rings, { stagger, duration: 0.4 });
    stage.undraw(4.4, rings, { duration: 0.1 });
    stage.moveEach(4.5, [...left, ...right], { stagger: 0.015, duration: 0.9 });
    stage.highlight(5.6, 't1', { duration: 0.4 });
    stage.appear(5.6, ['t1', 't2'], { stagger: 0.2 });
  },
};
