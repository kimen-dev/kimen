import type { SceneDefinition } from '../engine/stage.js';

interface BigNumberData {
  readonly question: string;
  readonly value: number;
  readonly unit: string;
  readonly factors: readonly string[];
  readonly operators: readonly string[];
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;

export const definition: SceneDefinition<BigNumberData> = {
  descriptor: {
    id: 'big-number',
    name: 'Key figure',
    family: 'things-and-quantities',
    question: 'How much is it?',
    use: 'To explain one figure by showing the factors that produce it.',
    avoid: 'For comparisons, rankings or change over time.',
    fields: {
      question: { ...text, target: { pattern: 'q', slot: 'text' } },
      value: { kind: 'number', required: true, target: { pattern: 'n', slot: 'number' } },
      unit: { ...text, target: { pattern: 'u', slot: 'text' } },
      factors: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { ...text, target: { pattern: 'c{i}', slot: 'label' } },
      },
      operators: {
        kind: 'list',
        min: 1,
        max: 5,
        required: true,
        item: { ...text, target: { pattern: 'x{i}', slot: 'text' } },
      },
    },
    rules: [
      {
        kind: 'list-length-offset',
        path: 'operators',
        source: 'factors',
        offset: -1,
        code: 'operator-count',
        message: 'needs one sign between each pair of factors',
      },
    ],
    parts: [
      { pattern: 'q' },
      { pattern: 'n' },
      { pattern: 'u' },
      { pattern: 'c{i}', list: 'factors' },
      { pattern: 'x{i}', list: 'operators' },
    ],
    schedule: {
      profile: {
        duration: 8.8,
        steps: [
          [0, 'How many seconds are in a day?'],
          [1.6, 'Eighty-six thousand four hundred.'],
          [4.2, 'It is 24 hours times 60 minutes times 60 seconds.'],
          [6.8, 'A big number reads better next to its reference.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.text({
      id: 'q',
      x: 320,
      y: 70,
      text: data.question,
      family: 'display',
      size: 26,
      weight: 500,
      width: 580,
      height: 55,
      ink: 'ink-muted',
      hidden: true,
    });
    stage.num({
      id: 'n',
      x: 320,
      y: 186,
      value: 0,
      family: 'display',
      size: 92,
      weight: 500,
      width: 500,
      height: 105,
      ...(!Number.isInteger(data.value) ? { significantDigits: 16 } : {}),
      hidden: true,
    });
    stage.text({
      id: 'u',
      x: 320,
      y: 222,
      text: data.unit,
      size: 18,
      weight: 500,
      width: 580,
      height: 27,
      ink: 'ink-muted',
      hidden: true,
    });
    const spacing = Math.min(124, 580 / data.factors.length);
    const width = Math.min(92, spacing - 32);
    const center = (index: number) => 320 + (index - (data.factors.length - 1) / 2) * spacing;
    data.factors.forEach((label, index) => {
      const x = center(index) - width / 2;
      stage.box({ id: `c${String(index)}`, x, y: 260, width, height: 38, label, hidden: true });
    });
    data.operators.forEach((operator, index) => {
      stage.text({
        id: `x${String(index)}`,
        x: center(index) + spacing / 2,
        y: 285,
        text: operator,
        size: 20,
        weight: 500,
        width: spacing - width - 4,
        height: 25,
        ink: 'ink-muted',
        hidden: true,
      });
    });
    const parts = data.factors.flatMap((_, index) =>
      index < data.operators.length
        ? [`c${String(index)}`, `x${String(index)}`]
        : [`c${String(index)}`],
    );
    stage.appear(0.2, 'q');
    stage.count(1.7, 'n', data.value, { duration: 1.8 });
    stage.appear(2.6, 'u');
    stage.appear(4.3, parts, { stagger: Math.min(0.18, 1.5 / (parts.length - 1)) });
    stage.highlight(6.9, 'n', { duration: 0.5 });
  },
};
