import type { SceneDefinition } from '../engine/stage.js';

interface AggregateData {
  readonly values: readonly number[];
  readonly label: string;
  readonly result: string;
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;

function arithmeticMean(values: readonly number[], magnitude: number): number {
  // Binary scaling leaves the significands intact and keeps the intermediate sums finite.
  const count = values.length;
  const divisor = magnitude >= Number.MAX_VALUE / count ? 2 ** Math.ceil(Math.log2(count)) : 1;
  let sum = 0;
  let correction = 0;
  let remainder = 0;
  for (const value of [...values].sort((a, b) => a - b)) {
    const term = value / divisor;
    remainder += value - term * divisor;
    const next = sum + term;
    correction += Math.abs(sum) >= Math.abs(term) ? sum - next + term : term - next + sum;
    sum = next;
  }
  const total = sum + correction;
  // Recover terms rounded during binary scaling before dividing in the subnormal range.
  const unscaled = total * divisor;
  return Number.isFinite(unscaled) ? (unscaled + remainder) / count : (total / count) * divisor;
}

export const definition: SceneDefinition<AggregateData> = {
  descriptor: {
    id: 'aggregate',
    name: 'Aggregate',
    family: 'compare-and-compose',
    question: 'What single number sums it up?',
    use: 'To show how signed deviations balance around the arithmetic mean.',
    avoid: 'For a distribution whose spread or outliers matter more than its center.',
    fields: {
      label: { ...text, target: { pattern: 'ml', slot: 'text' } },
      result: { ...text, template: '{n}', target: { pattern: 'big', slot: 'number' } },
      values: { kind: 'list', required: true, min: 2, max: 8, item: { kind: 'number' } },
    },
    parts: [
      { pattern: 'ml' },
      { pattern: 'big' },
      { pattern: 'mean' },
      { pattern: 'd{i}', list: 'values' },
      { pattern: 'r{i}', list: 'values' },
    ],
    schedule: {
      profile: {
        duration: 9.6,
        steps: [
          [0, 'Eight values.'],
          [1.8, 'The mean is the height where they balance.'],
          [3.8, 'Each value leaves its distance to the mean...'],
          [5.8, '...those above and below cancel out...'],
          [7.8, '...and a single number is left: 5.'],
        ],
      },
    },
  },
  build(stage, data) {
    const scale = Math.max(1, ...data.values.map(Math.abs));
    const values = data.values.map((value) => value / scale);
    const result = arithmeticMean(data.values, scale);
    const mean = result / scale;
    const min = Math.min(0, ...values);
    const max = Math.max(0, ...values);
    const span = Math.max(264 / 28 / scale, max - min, ((mean - min) * 264) / 200);
    const yAt = (value: number) => 300 - 264 * ((value - min) / span);
    const middle = yAt(mean);
    stage.line({ id: 'mean', d: `M90 ${String(middle)}H560`, dashed: true, hidden: true });
    stage.text({
      id: 'ml',
      x: 566,
      y: middle + 5,
      text: data.label,
      anchor: 'start',
      width: 68,
      height: 20,
      size: 13,
      weight: 600,
      ink: 'ink-muted',
      hidden: true,
    });
    const ids: string[] = [];
    let deviation = 0;
    values.forEach((value, index) => {
      const suffix = String(index);
      const id = `d${suffix}`;
      const x = 120 + (420 * index) / (values.length - 1);
      const y = yAt(value);
      if (y !== middle) {
        const range = `r${suffix}`;
        stage.rect({ id: range, x: x - 1.5, y: middle, width: 3, height: 0 });
        const start = 3.9 + deviation * 0.12;
        stage.highlight(start, range, { duration: 0 });
        stage.morph(
          start,
          range,
          { y: Math.min(y, middle), height: Math.abs(y - middle) },
          { duration: 0.5 },
        );
        stage.morph(5.9, range, { y: middle, height: 0 }, { duration: 1.4 });
        deviation += 1;
      }
      stage.dot({ id, x, y, radius: 8, hidden: true });
      ids.push(id);
      stage.move(5.9, id, { x: 0, y: middle - y, duration: 1.4 });
    });
    stage.num({
      id: 'big',
      x: 320,
      y: 70,
      family: 'display',
      size: 44,
      weight: 500,
      width: 500,
      height: 53,
      value: result,
      significantDigits: 12,
      template: data.result,
      hidden: true,
    });
    stage.appear(0.2, ids, { stagger: 0.1, rise: 0 });
    stage.draw(1.9, 'mean', { duration: 0.8 });
    stage.appear(2.4, 'ml', { rise: 0 });
    stage.highlight(7.9, ['mean', ...ids], { stagger: 0.03 });
    stage.appear(7.9, 'big', { rise: 0 });
  },
};
