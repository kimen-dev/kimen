import type { SceneDefinition } from '../engine/stage.js';

interface DistributionData {
  readonly samples: readonly number[];
  readonly binCount: number;
  readonly axis: readonly string[];
  readonly outlier?: string;
  readonly note?: string;
}

const text = { kind: 'text', min: 1, max: 60, nonblank: true } as const;
const left = 72;
const plotWidth = 512;

export const definition: SceneDefinition<DistributionData> = {
  descriptor: {
    id: 'distribution',
    name: 'Distribution',
    family: 'compare-and-compose',
    question: 'How are the values spread?',
    use: 'To show where observations cluster and identify the largest observation.',
    avoid: 'For a single average or a relationship between two variables.',
    fields: {
      axis: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { ...text, target: { pattern: 'tk{i}', slot: 'text' } },
      },
      binCount: { kind: 'integer', required: true, min: 2, max: 8 },
      samples: {
        kind: 'list',
        required: true,
        min: 2,
        max: 30,
        item: { kind: 'number', min: 0, max: 1 },
      },
      outlier: { ...text, target: { pattern: 'co', slot: 'text' } },
      note: { ...text, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      { pattern: 'tk{i}', list: 'axis' },
      { pattern: 'd{i}', list: 'samples' },
      { pattern: 'ax' },
      { pattern: 'co' },
      { pattern: 'co-line' },
      { pattern: 'note' },
    ],
    schedule: {
      profile: {
        duration: 9,
        steps: [
          [0, 'Each dot is one API request.'],
          [1.8, 'Each falls into its time bin and stacks up.'],
          [4.6, 'Most take between 100 and 300 ms.'],
          [6.6, 'And one takes 750 ms: the outlier.'],
        ],
      },
    },
  },
  build(stage, data) {
    const { samples, binCount, axis, outlier, note } = data;
    const binWidth = plotWidth / binCount;
    const bins = samples.map((value) => Math.min(binCount - 1, Math.floor(value * binCount)));
    const counts = Array.from(
      { length: binCount },
      (_, bin) => bins.filter((value) => value === bin).length,
    );
    const stackGap = Math.min(16, 233 / Math.max(1, Math.max(...counts) - 1));
    const radius = Math.min(6.5, stackGap * 0.42);
    const bulk = counts.slice(0, -1).reduce((best, count, bin) => {
      const pair = (index: number) => (counts[index] ?? 0) + (counts[index + 1] ?? 0);
      return count + (counts[bin + 1] ?? 0) > pair(best) ? bin : best;
    }, 0);
    const outlierIndex = samples.lastIndexOf(Math.max(...samples));
    const ids: string[] = [];
    const moves: [string, number, number][] = [];
    const selected: string[] = [];
    const used = counts.map(() => 0);
    const tickIds: string[] = [];
    let outX = 0;
    let outY = 0;

    stage.line({ id: 'ax', d: 'M72 302H584', weight: 1.25, hidden: true });
    axis.forEach((text, index) => {
      const id = `tk${String(index)}`;
      const x = left + (index * plotWidth) / (axis.length - 1);
      stage.text({
        id,
        x,
        y: 324,
        text,
        size: 13,
        weight: 500,
        width: Math.min(100, 2 * Math.min(x - 4, 636 - x)),
        height: 20,
        ink: 'ink-muted',
        hidden: true,
      });
      tickIds.push(id);
    });
    bins.forEach((bin, index) => {
      const id = `d${String(index)}`;
      const level = index === outlierIndex ? (counts[bin] ?? 1) - 1 : (used[bin] ?? 0);
      if (index !== outlierIndex) used[bin] = level + 1;
      const x = 60 + index * 17.8;
      const y = 40 + ((index * 37) % 5) * 9;
      const targetX = left + (bin + 0.5) * binWidth;
      const targetY = 287 - level * stackGap;
      stage.dot({ id, x, y, radius, hidden: true });
      ids.push(id);
      moves.push([id, targetX - x, targetY - y]);
      if (bin === bulk || bin === bulk + 1) selected.push(id);
      if (index === outlierIndex) {
        outX = targetX;
        outY = targetY;
      }
    });
    if (outlier !== undefined) {
      const end = Math.max(40, outY - 37);
      stage.callout({
        id: 'co',
        x: outX,
        y: end - 8,
        text: outlier,
        width: Math.min(288, 2 * Math.min(outX - 6, 634 - outX)),
        height: 20,
        size: 15,
        weight: 600,
        ink: 'ink-muted',
        halo: true,
        arrow: false,
        d: `M${String(outX)} ${String(outY - 11)}V${String(end)}`,
      });
    }
    if (note !== undefined) {
      stage.text({
        id: 'note',
        x: 626,
        y: 348,
        text: note,
        anchor: 'end',
        width: 450,
        height: 18,
        size: 12,
        weight: 450,
        ink: 'ink-muted',
      });
    }
    stage.appear(0.2, ids, { stagger: 0.03, rise: 0 });
    stage.draw(1.6, 'ax', { duration: 0.6 });
    stage.appear(1.9, tickIds, { stagger: 0.05, rise: 0 });
    stage.moveEach(1.9, moves, { stagger: 0.06, duration: 0.8 });
    stage.focus(4.7, [...selected, 'ax', ...tickIds, ...(note === undefined ? [] : ['note'])]);
    stage.unfocus(6.7);
    stage.highlight(6.8, `d${String(outlierIndex)}`);
    if (outlier !== undefined) stage.point(6.9, 'co');
  },
};
