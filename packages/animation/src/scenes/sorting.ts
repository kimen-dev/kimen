import { codeTextFormats } from '../contracts/scene-definition.js';
import type { Schedule, Step } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface SortingData {
  readonly values: readonly string[];
}

const opening: Step = [0, 'Seven values, out of order.'];
const profiles = {
  2: {
    duration: 6,
    steps: [
      [0, 'Two values in their starting order.'],
      [2, 'Put the smallest first.'],
      [4, 'Sorted.'],
    ],
  },
  3: {
    duration: 7.4,
    steps: [
      [0, 'The values are in their starting order.'],
      [1.6, 'Put the smallest first.'],
      [3.8, 'Repeat with the values still to place.'],
      [5.8, 'Sorted.'],
    ],
  },
  7: {
    duration: 9.4,
    steps: [
      opening,
      [1.6, 'It finds the smallest and puts it first.'],
      [3.5, 'It repeats with the rest: find, compare, swap.'],
      [6.2, 'What is already in place changes state.'],
      [7.8, 'Sorted.'],
    ],
  },
} satisfies Record<number, Schedule>;

const middleCounts: Schedule = {
  ...profiles[7],
  steps: [profiles[3].steps[0] ?? opening, ...profiles[7].steps.slice(1)],
};

const decimalKey = (value: string): bigint => {
  const [whole = '0', fraction = ''] = value.split('.');
  return BigInt(whole + fraction.padEnd(60, '0'));
};

export const definition: SceneDefinition<SortingData> = {
  descriptor: {
    id: 'sorting',
    name: 'Algorithm step by step',
    family: 'code-and-ai',
    question: 'How does the algorithm get there?',
    use: 'To show a small numeric array being compared and settled by selection sort.',
    avoid: 'For source code execution (trace) or an already ordered result (ranking).',
    fields: {
      values: {
        kind: 'list',
        min: 2,
        max: 7,
        required: true,
        item: {
          kind: 'text',
          pattern: codeTextFormats.decimal,
          max: 60,
          target: { pattern: 't{i}', slot: 'text' },
        },
      },
    },
    parts: [
      { pattern: 'b{i}', list: 'values' },
      { pattern: 't{i}', list: 'values' },
      { pattern: 's{i}', list: 'values' },
      { pattern: 'axis' },
    ],
    schedule: {
      list: 'values',
      profiles: {
        2: profiles[2],
        3: profiles[3],
        4: profiles[3],
        5: middleCounts,
        6: middleCounts,
        7: profiles[7],
      },
    },
  },
  build(stage, data, schedule) {
    const values = data.values.map(Number);
    const orderKeys = data.values.map(decimalKey);
    const count = values.length;
    const positions = values.map((_, index) => index);
    const ids = (index: number) =>
      [`b${String(index)}`, `t${String(index)}`, `s${String(index)}`] as const;
    const left = 128 + (7 - count) * 32;
    const low = Math.min(0, ...values);
    const high = Math.max(0, ...values);
    const scale = 210 / (high - low || 1);
    const zero = 290 + low * scale;
    if (low < 0)
      stage.line({
        id: 'axis',
        d: `M${String(left - 8)} ${String(zero)}H${String(left + (count - 1) * 64 + 56)}`,
      });
    data.values.forEach((value, index) => {
      const [bar, label, settled] = ids(index);
      const x = left + index * 64;
      const magnitude = (values[index] ?? 0) * scale;
      stage.rect({
        id: bar,
        x,
        y: zero - Math.max(0, magnitude),
        width: 48,
        height: Math.max(2, Math.abs(magnitude)),
        radius: 4,
        hidden: true,
      });
      stage.text({
        id: label,
        x: x + 24,
        y: 314,
        width: 58,
        size: 15,
        weight: 600,
        text: value,
        hidden: true,
      });
      stage.text({
        id: settled,
        x: x + 24,
        y: 339,
        width: 48,
        size: 15,
        weight: 600,
        text: '✓',
        hidden: true,
      });
    });
    stage.appear(
      0.2,
      positions.flatMap((index) => ids(index).slice(0, 2)),
      { stagger: 0.04, rise: 0 },
    );

    const passesPerBeat =
      count >= 5 ? [2, Math.min(3, count - 4), 1] : count > 2 ? [1, count - 2] : [1];
    let settledCount = 0;
    passesPerBeat.forEach((passes, beat) => {
      const start = schedule.steps[beat + 1]?.[0] ?? 0;
      const end = schedule.steps[beat + 2]?.[0] ?? schedule.duration;
      const cadence = (end - start) / passes;
      for (let pass = 0; pass < passes; pass += 1) {
        const slot = settledCount++;
        let minimum = slot;
        for (let candidate = slot + 1; candidate < count; candidate += 1) {
          if (
            (orderKeys[positions[candidate] ?? 0] ?? 0n) <
            (orderKeys[positions[minimum] ?? 0] ?? 0n)
          )
            minimum = candidate;
        }
        const displaced = positions[slot] ?? 0;
        const picked = positions[minimum] ?? 0;
        const [bar, , sign] = ids(picked);
        const t = start + pass * cadence;
        stage.highlight(t + cadence * 0.1, bar, { duration: cadence * 0.25 });
        if (minimum !== slot) {
          positions[slot] = picked;
          positions[minimum] = displaced;
          stage.move(t + cadence * 0.42, ids(picked), {
            x: (slot - picked) * 64,
            y: 0,
            duration: cadence * 0.45,
          });
          stage.move(t + cadence * 0.42, ids(displaced), {
            x: (minimum - displaced) * 64,
            y: 0,
            duration: cadence * 0.45,
          });
        }
        stage.unhl(t + cadence * 0.87, bar, { duration: cadence * 0.1 });
        stage.good(t + cadence * 0.87, bar, { duration: cadence * 0.1 });
        stage.appear(t + cadence * 0.87, sign, { duration: cadence * 0.1, rise: 0 });
      }
    });
    const [bar, , sign] = ids(positions.at(-1) ?? 0);
    const close = schedule.steps.at(-1)?.[0] ?? 0;
    stage.good(close, bar, { duration: 0.2 });
    stage.appear(close, sign, { duration: 0.2, rise: 0 });
  },
};
