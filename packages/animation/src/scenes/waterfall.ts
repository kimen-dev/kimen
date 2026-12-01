import type { Schedule } from '../contracts/scene-definition.js';
import { decimalQuantity } from '../contracts/scene-validation.js';
import type { SceneDefinition } from '../engine/stage.js';

interface WaterfallData {
  readonly bars: readonly { readonly label: string; readonly value: string }[];
  readonly note?: string;
}

function timing(duration: number, starts: readonly number[]): Schedule {
  return {
    duration,
    steps: starts.map((start, index) => [
      start,
      index === 0
        ? 'Read the starting total.'
        : index === starts.length - 1
          ? 'The signed changes explain the ending total.'
          : 'The running total changes.',
    ]),
  };
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;

export const definition: SceneDefinition<WaterfallData> = {
  descriptor: {
    id: 'waterfall',
    name: 'Waterfall',
    family: 'compare-and-compose',
    question: 'What took it from here to there?',
    use: 'To explain how signed contributions connect a start total and an end total.',
    avoid: 'For shares of one total or a series measured over many periods.',
    fields: {
      bars: {
        kind: 'list',
        min: 3,
        max: 6,
        required: true,
        item: {
          kind: 'object',
          fields: {
            label: { ...text, target: { pattern: 'n{i}', slot: 'text' } },
            value: { ...text, target: { pattern: 'v{i}', slot: 'text' } },
          },
        },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    quantityRules: [
      {
        kind: 'waterfall-total',
        path: 'bars',
        field: 'value',
        code: 'end-total',
        message: 'must equal the starting total plus the signed changes',
      },
    ],
    parts: [
      ...['b{i}', 'n{i}', 'v{i}'].map((pattern) => ({ pattern, list: 'bars' })),
      { pattern: 'c{i}', list: 'bars', offset: -1 },
      { pattern: 'ax' },
      { pattern: 'note' },
    ],
    schedule: {
      list: 'bars',
      profiles: {
        3: timing(6.4, [0, 2, 4]),
        4: timing(8.4, [0, 2, 4.1, 6.2]),
        5: timing(9.4, [0, 1.8, 3.6, 5.4, 7.2]),
        6: {
          duration: 8.8,
          steps: [
            [0, 'January closes with 100 thousand in revenue.'],
            [1.8, 'New customers add 30...'],
            [3.4, '...churn takes away 15...'],
            [5, '...the price rise adds 10 and refunds take away 5.'],
            [6.6, 'February closes at 120: each bar explains part of the change.'],
          ],
        },
      },
    },
  },
  build(stage, { bars, note }, schedule) {
    const last = bars.length - 1;
    let running = 0n;
    const levels = bars.map(({ value }, index) => {
      const delta = decimalQuantity(value) ?? 0n;
      const total = index === 0 || index === last;
      const from = total ? 0n : running;
      const to = total ? delta : running + delta;
      running = to;
      return { from, to, total, delta };
    });
    const high = levels.reduce((max, { to }) => (to > max ? to : max), 0n);
    const low = levels.reduce((min, { to }) => (to < min ? to : min), 0n);
    const domain = high - low || 1n;
    const y = (value: bigint) => 310 - (Number(value - low) / Number(domain)) * 260;
    const width = bars.length < 6 ? 88 : 64;
    const stride = bars.length < 6 ? 108 : 92;
    const left = bars.length < 6 ? (604 - width - last * stride) / 2 : 40;

    bars.forEach(({ label, value }, i) => {
      const index = String(i);
      const level = levels[i];
      if (!level) return;
      const { from, to, total, delta } = level;
      const x = left + i * stride;
      const start = y(from);
      const end = y(to);
      const zero = from === to;
      const height = zero ? 0 : Math.max(2, Math.abs(end - start));
      const top = total ? (to >= from ? start - height : start) : to >= from ? end : end - height;
      const id = `b${index}`;
      if (height === 0)
        stage.line({ id, d: `M${String(x)} ${String(top)}H${String(x + width)}`, hidden: true });
      else
        stage.rect({
          id,
          x,
          y: top,
          width,
          height,
          markRadius: 1,
          ink: total ? 'mark' : delta > 0n ? 'positive' : 'negative',
          origin: to > from ? 'bottom' : 'top',
          hidden: true,
        });
      const center = x + width / 2;
      stage.text({
        id: `v${index}`,
        x: center,
        y: top - 8,
        text: value,
        width: stride - 8,
        size: 14,
        font: 'mono',
        hidden: true,
      });
      stage.text({
        id: `n${index}`,
        x: center,
        y: 330,
        text: label,
        width: stride - 8,
        size: 12.5,
        ink: 'ink-muted',
        hidden: true,
      });
      if (i < last)
        stage.line({
          id: `c${index}`,
          d: `M${String(x + width)} ${String(y(to))}H${String(x + stride)}`,
          dashed: true,
          weight: 1.25,
          hidden: true,
        });
      const cue = bars.length === 6 && i >= 4 ? i - 1 : i;
      const t =
        i === 0
          ? 0.3
          : (schedule.steps[cue]?.[0] ?? 0) + (bars.length === 6 && i === 4 ? 0.85 : 0.1);
      const packed = bars.length === 6 && (i === 3 || i === 4);
      if (height === 0) stage.draw(t, id, { duration: 0.6 });
      else stage.grow(t, id, { axis: 'y', duration: packed ? 0.5 : 0.6 });
      stage.appear(t + (packed ? 0.2 : 0.3), [`v${index}`, `n${index}`], {
        rise: 0,
        duration: packed ? 0.45 : 0.55,
      });
      if (i < last) stage.draw(t + (packed ? 0.45 : 0.6), `c${index}`, { duration: 0.28 });
      else stage.highlight(t + 0.8, [id, `v${index}`]);
    });
    stage.line({ id: 'ax', d: `M30 ${String(y(0n))}H600`, weight: 1.25, hidden: true });
    stage.draw(0.1, 'ax', { duration: 0.5 });
    if (note)
      stage.text({
        id: 'note',
        x: 626,
        y: 348,
        text: note,
        width: 360,
        size: 12,
        weight: 450,
        ink: 'ink-subtle',
        anchor: 'end',
      });
  },
};
