import type { SceneDefinition } from '../engine/stage.js';

interface LadderData {
  readonly rungs: readonly string[];
  readonly case: string;
  readonly rule: string;
  readonly exception: string;
}

const bars = [
  140, 120, 180, 95, 210, 160, 130, 250, 110, 175, 90, 230, 150, 120, 410, 190, 135, 105, 260, 170,
  145, 115, 200, 125, 280, 155, 100, 185, 140, 165,
];

export const definition: SceneDefinition<LadderData> = {
  descriptor: {
    id: 'ladder',
    name: 'Ladder of abstraction',
    family: 'ideas-and-language',
    question: 'How does the case relate to the rule?',
    use: 'To move from one case through a group of cases to a rule and return to an exception.',
    avoid: 'For a single definition or a measured distribution.',
    fields: {
      rungs: {
        kind: 'list',
        required: true,
        min: 3,
        max: 3,
        item: {
          kind: 'text',
          min: 1,
          max: 60,
          nonblank: true,
          target: { pattern: 'rt{i}', slot: 'text' },
        },
      },
      case: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'onet', slot: 'text' },
      },
      rule: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'pt', slot: 'text' },
      },
      exception: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'co', slot: 'text' },
      },
    },
    parts: [
      { pattern: 'rt{i}', list: 'rungs' },
      { pattern: 'rd{i}', list: 'rungs' },
      ...['rl', 'one', 'onet', 'p', 'pt', 'co', 'co-line'].map((pattern) => ({ pattern })),
      ...bars.map((_, i) => ({ pattern: `v${String(i)}` })),
    ],
    schedule: {
      profile: {
        duration: 9,
        steps: [
          [0, 'One case: this request took 120 ms.'],
          [2.2, 'Many cases: every request in a minute.'],
          [4.6, 'The rule: almost all take under 300 ms.'],
          [6.6, 'And back to one case: this one took 410 ms. Worth a look.'],
        ],
      },
    },
  },
  build(stage, data) {
    // Shrink only down to 12 units; a longer line keeps its size and truncates.
    const shrink = (value: string, width: number) =>
      stage.textWidth(value, { size: 12, width: 999 }) <= width && { fit: 'shrink' as const };
    stage.line({ id: 'rl', d: 'M34 90V274', weight: 2 });
    const rungs = data.rungs.map((text, index) => {
      const y = 96 + index * 86;
      const label = `rt${String(index)}`;
      const dot = `rd${String(index)}`;
      stage.dot({ id: dot, x: 34, y: y - 5, radius: 5 });
      stage.text({
        id: label,
        x: 48,
        y,
        text,
        size: 14,
        width: 142,
        height: 30,
        anchor: 'start',
        ...shrink(text, 142),
        ink: 'ink-muted',
      });
      return [dot, label];
    });
    stage.rect({
      id: 'one',
      x: 200,
      y: 240,
      width: 0,
      height: 26,
      radius: 4,
      hidden: true,
    });
    stage.text({
      id: 'onet',
      x: 354,
      y: 258,
      text: data.case,
      size: 15,
      width: 244,
      height: 26,
      anchor: 'start',
      ...shrink(data.case, 244),
      hidden: true,
    });
    const ids = bars.map((_, i) => {
      const id = `v${String(i)}`;
      stage.rect({
        id,
        x: 200 + i * 13,
        y: 300,
        width: 8,
        height: 0,
        radius: 4,
        hidden: true,
      });
      return id;
    });
    stage.line({ id: 'p', d: 'M194 150H598', weight: 2, dashed: true, hidden: true });
    stage.text({
      id: 'pt',
      x: 598,
      y: 140,
      text: data.rule,
      size: 14,
      width: 198,
      height: 25,
      anchor: 'end',
      ...shrink(data.rule, 198),
      hidden: true,
    });
    stage.callout({
      id: 'co',
      d: 'M386 92H418',
      x: 424,
      y: 97,
      text: data.exception,
      size: 14,
      width: 174,
      height: 25,
      anchor: 'start',
      ...shrink(data.exception, 174),
    });
    const rung = (time: number, selected: number) => {
      rungs.forEach((parts, index) => {
        if (index === selected) stage.highlight(time, parts);
        else stage.unhl(time, parts);
      });
    };

    // The stage is one image to assistive technology: describe what the slots cut.
    stage.describe(0, Object.values(data).flat().join('; '));

    rung(0.2, 2);
    stage
      .appear(0.3, 'one', { duration: 0, rise: 0 })
      .morph(0.3, 'one', { width: 144 }, { duration: 0.8 });
    stage.appear(0.9, 'onet', { rise: 0 });
    rung(2.3, 1);
    stage.exit(2.3, ['one', 'onet'], { duration: 0.3 });
    ids.forEach((id, i) => {
      const time = 2.5 + i * 0.04;
      const height = (bars[i] ?? 0) * 0.5;
      stage
        .appear(time, id, { duration: 0, rise: 0 })
        .morph(time, id, { height, y: 300 - height }, { duration: 0.4 });
    });
    stage.flash(3.9, 'v1');
    rung(4.7, 0);
    stage.draw(4.7, 'p', { duration: 0.9 }).highlight(4.7, ['p', 'pt']);
    stage.appear(5.3, 'pt', { rise: 0 }).focus(5.4, ['v14']);
    rung(6.7, 2);
    stage.unfocus(6.7).unhl(6.7, ['p', 'pt']).bad(6.8, 'v14').point(7, 'co');
  },
};
