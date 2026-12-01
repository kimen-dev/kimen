import { type SceneField, statedAmount } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

export interface FlowVolumeData {
  readonly sources: readonly string[];
  readonly outcomes: readonly string[];
  readonly links?: readonly (readonly number[])[];
  readonly note?: string;
}

const label = {
  kind: 'text',
  required: true,
  min: 1,
  max: 60,
  nonblank: true,
} satisfies SceneField;
const example = { sources: [500, 300, 200], destinations: [120, 880] };
const allocation = [
  [80, 420],
  [25, 275],
  [15, 185],
] as const;
const serial = (value: number) => String(Math.round(value * 1_000_000) / 1_000_000);
const bandId = (row: number, col: number) => `f${String(row)}-${String(col)}`;
const allBands = Array.from({ length: 6 }, (_, row) =>
  Array.from({ length: 6 }, (_, col) => ({ pattern: bandId(row, col) })),
).flat();

function column(amounts: readonly number[], scale: number, side: 'l' | 'r') {
  const count = amounts.length;
  const gap = side === 'l' ? 12 : 15.6;
  let y = (360 - 220 - gap * (count - 1)) / 2 + (side === 'l' ? 2 : 7.8);
  const bars = amounts.map((amount) => {
    const height = amount * scale;
    const bar = { y, height, center: y + height / 2 };
    y += height + gap;
    return bar;
  });
  const centers: number[] = [];
  bars.forEach(({ center }, index) => {
    const low = (centers[index - 1] ?? 2) + 22;
    const high = 324 - (count - 1 - index) * 22;
    centers.push(Math.min(high, Math.max(low, center)));
  });
  return bars.map((bar, i) => ({ ...bar, labelY: centers[i] ?? bar.center }));
}

export const definition: SceneDefinition<FlowVolumeData> = {
  descriptor: {
    id: 'flow-volume',
    name: 'Flow of amounts',
    family: 'mechanisms',
    question: 'Where does it come from and where does it go?',
    use: 'To explain how measurable amounts from several sources split across destinations.',
    avoid: 'For ordered losses or shares of a single total.',
    fields: {
      sources: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { ...label, target: { pattern: 'lt{i}', slot: 'text' } },
      },
      outcomes: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { ...label, target: { pattern: 'rt{i}', slot: 'text' } },
      },
      links: {
        kind: 'list',
        min: 2,
        max: 6,
        item: {
          kind: 'list',
          min: 2,
          max: 6,
          item: { kind: 'integer', min: 0, max: 1_000_000_000 },
        },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    parts: [
      ...['l{i}', 'lt{i}', 'll{i}'].map((pattern) => ({ pattern, list: 'sources' })),
      ...['r{i}', 'rt{i}', 'rl{i}'].map((pattern) => ({ pattern, list: 'outcomes' })),
      ...allBands,
      { pattern: 'note' },
    ],
    rules: [
      {
        kind: 'conserved-flow',
        source: 'sources',
        destination: 'outcomes',
        path: 'links',
        code: 'flow-allocation',
        message: 'must specify the amounts sent from each source to each destination',
        example,
      },
    ],
    schedule: {
      profile: {
        duration: 8.6,
        steps: [
          [0, 'A thousand visits arrive by three paths.'],
          [2, 'Each band carries its amount: thickness is the number.'],
          [4.4, 'Most leave: 880 of 1,000.'],
          [6.2, 'Only 120 buy, mostly arriving from search.'],
        ],
      },
    },
  },
  build(stage, data) {
    const sources = data.sources.map((text) => statedAmount(text) ?? 0);
    const outcomes = data.outcomes.map((text) => statedAmount(text) ?? 0);
    const scale = 220 / sources.reduce((sum, amount) => sum + amount, 0);
    const left = column(sources, scale, 'l');
    const right = column(outcomes, scale, 'r');
    const offsets = [left.map(({ y }) => y), right.map(({ y }) => y)] as const;
    const bands: { id: string; amount: number; col: number }[] = [];
    (data.links ?? allocation).forEach((row, i) => {
      row.forEach((amount, j) => {
        const from = offsets[0][i];
        const to = offsets[1][j];
        if (!amount || from === undefined || to === undefined) return;
        const width = amount * scale;
        const y1 = serial(from + width / 2);
        const y2 = serial(to + width / 2);
        offsets[0][i] = from + width;
        offsets[1][j] = to + width;
        const id = bandId(i, j);
        stage.line({
          id,
          d: `M146 ${y1}C320 ${y1} 320 ${y2} 494 ${y2}`,
          ink: j === 0 ? 'series-2' : j % 2 === 0 ? 'series-4' : 'connector',
          weight: width,
          cap: 'butt',
          hidden: true,
        });
        bands.push({ id, amount, col: j });
      });
    });

    const registerColumn = (
      bars: ReturnType<typeof column>,
      labels: readonly string[],
      side: 'l' | 'r',
    ) =>
      bars.flatMap(({ y, height, center, labelY }, i) => {
        const label = labels[i];
        if (label === undefined) return [];
        const suffix = String(i);
        const mark = `${side}${suffix}`;
        const text = `${side}t${suffix}`;
        const line = `${side}l${suffix}`;
        const leftSide = side === 'l';
        const barX = leftSide ? 134 : 494;
        stage.rect({ id: mark, x: barX, y, width: 12, height, radius: 2, hidden: true });
        stage.text({
          id: text,
          x: leftSide ? 124 : 516,
          y: labelY + 5,
          width: 112,
          height: 17,
          text: label,
          anchor: leftSide ? 'end' : 'start',
          size: 13,
          weight: leftSide ? 400 : 600,
          hidden: true,
        });
        if (Math.abs(labelY - center) <= 1) return [mark, text];
        stage.line({
          id: line,
          hidden: true,
          d: `M${String(leftSide ? 134 : 506)} ${serial(center)}L${String(leftSide ? 128 : 512)} ${serial(labelY)}`,
        });
        stage.draw(leftSide ? 0.85 : 3.5, line, { duration: 0.4 });
        return [mark, text];
      });

    const sourceParts = registerColumn(left, data.sources, 'l');
    const outcomeParts = registerColumn(right, data.outcomes, 'r');
    if (data.note)
      stage.onHud(() => {
        stage.text({
          id: 'note',
          x: 626,
          y: 348,
          width: 450,
          height: 18,
          size: 12,
          weight: 400,
          anchor: 'end',
          ink: 'ink-subtle',
          text: data.note ?? '',
        });
      });
    stage.appear(0.2, sourceParts, {
      stagger: Math.min(0.12, 1.2 / Math.max(1, sourceParts.length - 1)),
      rise: 0,
    });
    stage.draw(
      2.1,
      bands.map(({ id }) => id),
      {
        stagger: Math.min(0.2, 1.15 / Math.max(1, bands.length - 1)),
        duration: 1.1,
      },
    );
    stage.appear(3, outcomeParts, {
      stagger: Math.min(0.15, 0.8 / Math.max(1, outcomeParts.length - 1)),
      rise: 0,
    });
    const firstFocus = outcomes.reduce(
      (largest, amount, i) => (i > 0 && amount > (outcomes[largest] ?? 0) ? i : largest),
      1,
    );
    const first = [`r${String(firstFocus)}`, `rt${String(firstFocus)}`];
    stage.highlight(4.5, first);
    stage.unhl(6.2, first);
    const final = bands.filter(({ col }) => col === 0);
    stage.highlight(6.3, [...final.map(({ id }) => id), 'r0', 'rt0']);
    const largest = final.reduce<(typeof bands)[number] | undefined>(
      (best, band) => (!best || band.amount > best.amount ? band : best),
      undefined,
    );
    if (largest) stage.flash(6.9, largest.id);
  },
};
