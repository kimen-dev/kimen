import {
  measurementFirst,
  measurementLast,
  type SceneField,
} from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface SlopeData {
  readonly left: string;
  readonly right: string;
  readonly rows: readonly { left: string; right: string }[];
  readonly note?: string;
}

function readEndpoint(text: string, pattern: RegExp) {
  const groups = pattern.exec(text)?.groups;
  return {
    amount: groups?.['amount'] ?? '',
    value: Math.round(Number(groups?.['value']?.replace('−', '-')) * 100_000_000),
  };
}

const text = (pattern: string): SceneField & { kind: 'text' } => ({
  kind: 'text',
  min: 1,
  max: 60,
  nonblank: true,
  required: true,
  target: { pattern, slot: 'text' },
});

function separateLabels(input: readonly number[]): number[] {
  const pitch = 17;
  const ranked = input.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  const centers: number[] = [];
  let previous = 64;
  ranked.forEach(({ y, index }, rank) => {
    const upper = 320 - (ranked.length - rank - 1) * pitch;
    const center = Math.min(upper, Math.max(y, previous + pitch));
    centers[index] = center;
    previous = center;
  });
  return centers;
}

export const definition: SceneDefinition<SlopeData> = {
  descriptor: {
    id: 'slope',
    name: 'Slope chart',
    family: 'compare-and-compose',
    question: 'What went up and what went down?',
    use: 'To connect the same measurements across two moments on one scale.',
    avoid: 'Use trend for many moments or before-after for a single qualitative change.',
    fields: {
      left: text('hl'),
      right: text('hr'),
      rows: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: {
          kind: 'object',
          fields: {
            left: {
              ...text('tl{i}'),
              pattern: {
                source: measurementLast.source,
                code: 'endpoint-format',
                message:
                  'must contain a label, two spaces and a decimal value with an optional unit',
              },
            },
            right: {
              ...text('tr{i}'),
              pattern: {
                source: measurementFirst.source,
                code: 'endpoint-format',
                message:
                  'must contain a decimal value with an optional unit, two spaces and a label',
              },
            },
          },
        },
      },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    rules: [
      {
        kind: 'measurement-unit',
        source: 'rows',
        path: 'rows',
        left: 'left',
        right: 'right',
        code: 'endpoint-unit',
        message: 'must use the same unit across all endpoints',
      },
    ],
    parts: [
      { pattern: 'al' },
      { pattern: 'ar' },
      { pattern: 'hl' },
      { pattern: 'hr' },
      { pattern: 'l{i}', list: 'rows' },
      { pattern: 'p{i}', list: 'rows' },
      { pattern: 'q{i}', list: 'rows' },
      { pattern: 'tl{i}', list: 'rows' },
      { pattern: 'tr{i}', list: 'rows' },
      { pattern: 'leader-left{i}', list: 'rows' },
      { pattern: 'leader-right{i}', list: 'rows' },
      { pattern: 'note' },
    ],
    schedule: {
      profile: {
        duration: 8.4,
        steps: [
          [0, 'See the first set of measurements.'],
          [2.2, 'Each line joins the two measurements for an item.'],
          [4.6, 'The slopes show the direction of change.'],
          [6.2, 'Look at the highlighted change.'],
        ],
      },
    },
  },
  build(stage, data) {
    const start = data.rows.map((row) => readEndpoint(row.left, measurementLast));
    const end = data.rows.map((row) => readEndpoint(row.right, measurementFirst));
    const left = start.map(({ value }) => value);
    const right = end.map(({ value }) => value);
    const low = Math.min(...left, ...right);
    const high = Math.max(...left, ...right);
    const tick = high === low ? 1 : Math.max(1, 0.5 * 10 ** Math.floor(Math.log10(high - low)));
    const min = Math.floor(low / tick) * tick;
    const max = Math.ceil(high / tick) * tick;
    const toY = (measurement: number) =>
      high === low ? 200 : 320 - (240 * (measurement - min)) / (max - min);
    const leftY = left.map(toY);
    const rightY = right.map(toY);
    const leftText = separateLabels(leftY);
    const rightText = separateLabels(rightY);
    stage.line({ id: 'al', d: 'M220 70V310', weight: 1.25, hidden: true });
    stage.line({ id: 'ar', d: 'M420 70V310', weight: 1.25, hidden: true });
    stage.text({
      id: 'hl',
      x: 220,
      y: 56,
      text: data.left,
      size: 14,
      width: 184,
      ink: 'ink-muted',
      hidden: true,
    });
    stage.text({
      id: 'hr',
      x: 420,
      y: 56,
      text: data.right,
      size: 14,
      width: 184,
      ink: 'ink-muted',
      hidden: true,
    });
    const incoming: string[] = [];
    const outgoing: string[] = [];
    const lines: string[] = [];
    const leaders: { id: string; time: number }[] = [];
    const groups = data.rows.map((row, index) => {
      const suffix = String(index);
      const [line, first, last, labelLeft, labelRight] = [
        `l${suffix}`,
        `p${suffix}`,
        `q${suffix}`,
        `tl${suffix}`,
        `tr${suffix}`,
      ] as const;
      const y0 = leftY[index] ?? 320;
      const y1 = rightY[index] ?? 320;
      stage.line({
        id: line,
        d: `M220 ${String(y0)}L420 ${String(y1)}`,
        paint: 'mark',
        weight: 2,
        hidden: true,
      });
      stage.dot({ id: first, x: 220, y: y0, radius: 5, hidden: true });
      stage.dot({ id: last, x: 420, y: y1, radius: 5, hidden: true });
      const leftCenter = leftText[index] ?? y0;
      const rightCenter = rightText[index] ?? y1;
      const displaced: string[] = [];
      for (const [side, x, toX, y, center, time] of [
        ['left', 220, 210, y0, leftCenter, 0.46],
        ['right', 420, 430, y1, rightCenter, 2.98],
      ] as const) {
        if (center === y) continue;
        const id = `leader-${side}${suffix}`;
        stage.line({
          id,
          d: `M${String(x)} ${String(y)}L${String(toX)} ${String(center)}`,
          hidden: true,
        });
        leaders.push({ id, time: time + index * 0.16 });
        displaced.push(id);
      }
      stage.text({
        id: labelLeft,
        x: 208,
        y: leftCenter + 5,
        text: row.left,
        preserve: { value: `  ${start[index]?.amount ?? ''}`, side: 'end' },
        size: 13,
        weight: 500,
        width: 184,
        anchor: 'end',
        hidden: true,
      });
      stage.text({
        id: labelRight,
        x: 432,
        y: rightCenter + 5,
        text: row.right,
        preserve: { value: `${end[index]?.amount ?? ''}  `, side: 'start' },
        size: 13,
        weight: 500,
        width: 184,
        anchor: 'start',
        hidden: true,
      });
      incoming.push(first, labelLeft);
      outgoing.push(last, labelRight);
      lines.push(line);
      return [line, first, last, labelLeft, labelRight, ...displaced];
    });
    const axes = ['al', 'ar', 'hl', 'hr'];
    if (data.note?.trim()) {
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
      axes.push('note');
    }
    const changes = right.map((end, index) => end - (left[index] ?? end));
    const biggestIncrease = Math.max(...changes);
    const witness =
      biggestIncrease > 0
        ? changes.indexOf(biggestIncrease)
        : changes.findIndex((delta) => Math.abs(delta) === Math.max(...changes.map(Math.abs)));
    const remaining = groups.flatMap((group, index) => (index === witness ? [] : group));
    const selected = groups[witness] ?? [];
    stage.draw(0.1, ['al', 'ar'], { duration: 0.6 });
    stage.appear(0.3, ['hl', ...incoming], { stagger: 0.08, rise: 0 });
    stage.appear(2.3, 'hr', { rise: 0 });
    stage.draw(2.4, lines, { stagger: 0.15, duration: 0.6 });
    stage.appear(2.9, outgoing, { stagger: 0.08, rise: 0 });
    for (const { id, time } of leaders) stage.draw(time, id, { duration: 0.25 });
    stage.focus(4.7, [...remaining, ...axes]);
    stage.unfocus(6.2);
    stage.highlight(6.3, selected);
    stage.focus(6.3, [...selected, ...axes]);
  },
};
