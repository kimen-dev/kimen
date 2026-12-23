import type { Schedule } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface Pair {
  readonly concept: string;
  readonly everyday: string;
  readonly note?: string;
}

interface AnalogyData {
  readonly left: string;
  readonly right: string;
  readonly pairs: readonly Pair[];
}

function timing(duration: number, starts: readonly number[], paired = false): Schedule {
  return {
    duration,
    steps: starts.map((time, index) => [
      time,
      index === 0
        ? 'Here are the concept and its everyday equivalent.'
        : paired && index === starts.length - 1
          ? 'Here are the two remaining matches.'
          : 'This part of the concept matches this everyday example.',
    ]),
  };
}

export const definition: SceneDefinition<AnalogyData> = {
  descriptor: {
    id: 'analogy',
    name: 'Analogy',
    family: 'ideas-and-language',
    question: 'What is it like?',
    use: 'To map a new concept part by part onto something familiar.',
    avoid: 'For comparing two things of the same kind or defining a term.',
    fields: {
      left: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'hl', slot: 'text' },
      },
      right: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'hr', slot: 'text' },
      },
      pairs: {
        kind: 'list',
        required: true,
        min: 2,
        max: 6,
        item: {
          kind: 'object',
          fields: {
            concept: {
              kind: 'text',
              required: true,
              min: 1,
              max: 60,
              nonblank: true,
              target: { pattern: 'l{i}', slot: 'label' },
            },
            everyday: {
              kind: 'text',
              required: true,
              min: 1,
              max: 60,
              nonblank: true,
              target: { pattern: 'r{i}', slot: 'label' },
            },
            note: { kind: 'text', max: 60, target: { pattern: 'r{i}', slot: 'note' } },
          },
        },
      },
    },
    parts: [
      { pattern: 'hl' },
      { pattern: 'hr' },
      { pattern: 'l{i}', list: 'pairs' },
      { pattern: 'r{i}', list: 'pairs' },
      { pattern: 'c{i}', list: 'pairs' },
      { pattern: 'k1' },
      { pattern: 'k2' },
    ],
    schedule: {
      list: 'pairs',
      profiles: {
        2: timing(6, [0, 2, 4]),
        3: {
          duration: 9.4,
          steps: [
            [0, 'On the left, the concept; on the right, something everyday.'],
            [2, 'The database is the supermarket: it has it all, but it is far.'],
            [4.4, 'The cache is the fridge: a little, close at hand.'],
            [6.6, 'And the app is you: you check the fridge first.'],
          ],
        },
        4: timing(9.4, [0, 1.8, 3.6, 5.4, 7.2]),
        5: timing(10.8, [0, 1.8, 3.6, 5.4, 7.2, 9]),
        6: timing(10.8, [0, 1.8, 3.6, 5.4, 7.2, 9], true),
      },
    },
  },
  build(stage, data, schedule) {
    const count = data.pairs.length;
    const stride = Math.min(76, 254 / count);
    const height = Math.min(52, stride - 5);
    // Shrink only down to 12 units; a longer line keeps its size and truncates.
    const shrink = (value: string, width: number) =>
      stage.textWidth(value, { size: 12, width: 999 }) <= width && { fit: 'shrink' as const };
    const rowY = (index: number) => 84 + index * stride;
    const centerY = (index: number) => rowY(index) + height / 2;
    stage.text({
      id: 'hl',
      x: 170,
      y: 52,
      text: data.left,
      size: 14,
      width: 170,
      height: 26,
      ...shrink(data.left, 170),
      ink: 'ink-muted',
      hidden: true,
    });
    stage.text({
      id: 'hr',
      x: 470,
      y: 52,
      text: data.right,
      size: 14,
      width: 196,
      height: 26,
      ...shrink(data.right, 196),
      ink: 'ink-muted',
      hidden: true,
    });
    const rows = data.pairs.map(({ concept, everyday, note }, i) => {
      const suffix = String(i);
      const left = `l${suffix}`;
      const right = `r${suffix}`;
      const link = `c${suffix}`;
      const y = rowY(i);
      stage.box({ id: left, x: 85, y, width: 170, height, label: concept, hidden: true });
      stage.box({
        id: right,
        x: 372,
        y,
        width: 196,
        height,
        label: everyday,
        ...(note?.trim() ? { note } : {}),
        hidden: true,
      });
      stage.line({
        id: link,
        d: `M255 ${String(centerY(i))}H372`,
        dashed: true,
        hidden: true,
      });
      return { left, right, link };
    });
    // The stage is one image to assistive technology: describe what the slots cut.
    stage.describe(
      0,
      [data.left, data.right, ...data.pairs.flatMap<unknown>(Object.values)].join('; '),
    );
    stage.path({ id: 'pl', d: `M170 ${String(centerY(count - 1))}V${String(centerY(count - 2))}` });
    stage.path({ id: 'pr', d: `M470 ${String(centerY(count - 1))}V${String(centerY(count - 2))}` });
    stage.token({ id: 'k1' });
    stage.token({ id: 'k2' });
    stage.appear(0.2, ['hl', 'hr'], { rise: 0 });
    stage.appear(
      0.4,
      rows.flatMap(({ left, right }) => [left, right]),
      { stagger: count <= 3 ? 0.1 : 0.07 },
    );

    rows.forEach(({ left, right, link }, index) => {
      const start = schedule.steps[index + 1]?.[0];
      const time = start === undefined ? (schedule.steps.at(-1)?.[0] ?? 0) + 0.82 : start + 0.1;
      const previous = rows[index - 1];
      if (previous)
        stage.unhl(time, [previous.left, previous.right, previous.link], { duration: 0.2 });
      stage.draw(time, link, { duration: 0.5 });
      stage.highlight(time + 0.2, [left, right, link], { duration: 0.3 });
    });
    const duration = count === 3 ? 1 : count === 6 ? 0.4 : 0.65;
    const travel = count === 3 ? 7.6 : schedule.duration - duration - 0.05;
    stage.travel(travel, 'k1', 'pl', { duration, fade: true });
    stage.travel(travel, 'k2', 'pr', { duration, fade: true });
  },
};
