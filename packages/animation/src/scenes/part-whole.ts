import type { SceneField } from '../contracts/scene-definition.js';
import { decimalQuantity } from '../contracts/scene-validation.js';
import type { SceneDefinition } from '../engine/stage.js';

interface PartWholeData {
  readonly parts: readonly { readonly label: string; readonly share: string }[];
  readonly total: string;
  readonly check: string;
  readonly note?: string;
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;
const series = ['series-1', 'series-2', 'series-3', 'series-4'] as const;
const steps = [
  [0, 'A page’s total load time, whole.'],
  [2, 'It splits into its parts.'],
  [4.4, 'Scripts take more than a third.'],
  [6.6, 'And together they add back up to the total.'],
] as const;
const profile = { duration: 8.8, steps };

export const definition: SceneDefinition<PartWholeData> = {
  descriptor: {
    id: 'part-whole',
    name: 'Part and whole',
    family: 'compare-and-compose',
    question: 'What is it made of, and how much of each?',
    use: 'To explain a total split into two to five shares.',
    avoid: 'For parts with no measured share or changes between two totals.',
    fields: {
      parts: {
        kind: 'list',
        min: 2,
        max: 5,
        required: true,
        item: {
          kind: 'object',
          fields: {
            label: { ...text, target: { pattern: 'n{i}', slot: 'text' } },
            share: { ...text, target: { pattern: 'p{i}', slot: 'text' } },
          },
        },
      },
      total: { ...text, target: { pattern: 'tot', slot: 'text' } },
      check: { ...text, target: { pattern: 'tot2', slot: 'text' } },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    } satisfies Record<string, SceneField>,
    quantityRules: [
      {
        kind: 'percentage-total',
        path: 'parts',
        field: 'share',
        code: 'share-total',
        message: 'must sum to 100%',
      },
    ],
    parts: [
      ...['s{i}', 'n{i}', 'p{i}', 'leader{i}'].map((pattern) => ({ pattern, list: 'parts' })),
      ...['w', 'tot', 'tot2', 'note'].map((pattern) => ({ pattern })),
    ],
    schedule: { list: 'parts', profiles: { 2: profile, 3: profile, 4: profile, 5: profile } },
  },
  build(stage, data) {
    const count = data.parts.length;
    const quantities = data.parts.map(({ share }) => decimalQuantity(share.slice(0, -1)) ?? 0n);
    const total = quantities.reduce((sum, quantity) => sum + quantity, 0n);
    const widths = quantities.map((quantity) => (Number(quantity) / Number(total)) * 520);
    // Keep tiny shares visible and retain the same total length.
    const widest = widths.indexOf(Math.max(...widths));
    const visibleWidths = widths.map((width) => Math.max(2, width));
    const added = visibleWidths.reduce(
      (sum, width, index) => sum + width - (widths[index] ?? 0),
      0,
    );
    visibleWidths[widest] = (visibleWidths[widest] ?? 0) - added;
    const external = visibleWidths.some((width) => width < 42);
    const marks: string[] = [];
    const labels: string[] = [];
    const leaders: string[] = [];
    const shares: string[] = [];
    let left = 60;
    stage.rect({
      id: 'w',
      x: left,
      y: 150,
      width: 520,
      height: 60,
      radius: 6,
      ink: 'series-1',
      origin: 'left',
      hidden: true,
    });
    data.parts.forEach(({ label, share }, index) => {
      const suffix = String(index);
      const mark = `s${suffix}`;
      const name = `n${suffix}`;
      const amount = `p${suffix}`;
      const width = visibleWidths[index] ?? 0;
      const center = left + width / 2;
      const x = external ? 60 + ((index + 0.5) * 520) / count : center;
      const labelWidth = external ? 520 / count - 28 : width - 8;
      stage.rect({
        id: mark,
        x: left,
        y: 150,
        width,
        height: 60,
        radius: 6,
        ink: series[index % series.length] ?? series[0],
        hidden: true,
      });
      stage.text({
        id: name,
        x,
        y: external ? 111 : 136,
        text: label,
        width: external ? labelWidth : width - 2,
        size: 14,
        ink: 'ink-muted',
        hidden: true,
      });
      stage.text({
        id: amount,
        x,
        y: external ? 132 : 186,
        text: share,
        width: labelWidth,
        size: 14,
        family: 'mono',
        ink: external ? 'ink' : 'on-ink',
        hidden: true,
      });
      if (external) {
        const leader = `leader${suffix}`;
        stage.line({ id: leader, d: `M${String(x)} 137L${String(center)} 150`, hidden: true });
        leaders.push(leader);
      }
      const offset = (index - (count - 1) / 2) * 10;
      const group = leaders[index] ? [mark, name, amount, leaders[index]] : [mark, name, amount];
      stage.move(2.25, group, { x: offset, y: 0, duration: 0.8 });
      stage.move(6.8, group, { x: 0, y: 0, duration: 0.8 });
      marks.push(mark);
      labels.push(name);
      shares.push(amount);
      left += width;
    });
    stage.text({ id: 'tot', x: 320, y: 250, text: data.total, width: 520, size: 16, hidden: true });
    stage.text({
      id: 'tot2',
      x: 320,
      y: 250,
      text: data.check,
      width: 520,
      size: 16,
      hidden: true,
    });
    if (data.note)
      stage.text({
        id: 'note',
        x: 626,
        y: 348,
        text: data.note,
        width: 360,
        size: 12,
        weight: 450,
        ink: 'ink-subtle',
        anchor: 'end',
      });
    stage.grow(0.2, 'w', { axis: 'x', duration: 0.9 }).appear(0.9, 'tot');
    stage.exit(2.1, ['w', 'tot'], { duration: 0.15 });
    stage.appear(2.1, [...marks, ...shares], { duration: 0.15, rise: 0 });
    stage.appear(2.7, labels, { stagger: 0.1 }).draw(2.7, leaders, { duration: 0.5, stagger: 0.1 });
    stage
      .highlight(4.5, 'n1')
      .focus(4.5, [...marks, ...shares, ...leaders, 'n1', ...(data.note ? ['note'] : [])]);
    stage.unfocus(6.7).unhl(6.7, 'n1').appear(7.4, 'tot2');
  },
};
