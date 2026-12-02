import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface MythFactData {
  readonly myth: string;
  readonly mythText: readonly string[];
  readonly fact: string;
  readonly factText: readonly string[];
}

export const definition: SceneDefinition<MythFactData> = {
  descriptor: {
    id: 'myth-fact',
    name: 'Myth and fact',
    family: 'ideas-and-language',
    question: 'Is it true?',
    use: 'To strike through a widely held belief and reveal the correction.',
    avoid: 'For an open question or two valid alternatives.',
    fields: {
      myth: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'm', slot: 'label' },
      },
      mythText: {
        kind: 'list',
        required: true,
        min: 2,
        max: 2,
        item: { kind: 'text', min: 1, max: 60, nonblank: true },
      },
      fact: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'r', slot: 'label' },
      },
      factText: {
        kind: 'list',
        required: true,
        min: 2,
        max: 2,
        item: { kind: 'text', min: 1, max: 60, nonblank: true },
      },
    },
    parts: ['m', 'm1', 'm2', 'm1-strike', 'm2-strike', 'r', 'r1', 'r2'].map((pattern) => ({
      pattern,
    })),
    schedule: {
      profile: {
        duration: 7.2,
        steps: [
          [0, 'A widely held belief...'],
          [2.4, '...that is not quite true.'],
          [4.2, 'The fact: it is also tokens, rules and documentation.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.box({
      id: 'm',
      x: 60,
      y: 72,
      width: 92,
      height: 34,
      label: data.myth,
      hidden: true,
    });
    stage.box({
      id: 'r',
      x: 60,
      y: 196,
      width: 110,
      height: 34,
      label: data.fact,
      hidden: true,
    });
    const statements = (lines: readonly string[], id: string, x: number, y: number) =>
      lines.map((text, index) => {
        const part = `${id}${String(index + 1)}`;
        stage.text({
          id: part,
          ...(captureTextLayout
            ? {
                sourcePath: `data.${lines === data.mythText ? 'mythText' : 'factText'}[${String(index)}]`,
              }
            : {}),
          x,
          y: y + index * 34,
          text,
          family: 'display',
          size: 26,
          weight: 500,
          anchor: 'start',
          width: 604 - x,
          height: 31,
          fit: 'shrink',
          hidden: id === 'm',
        });
        return part;
      });
    const myth = statements(data.mythText, 'm', 176, 96);
    const fact = statements(data.factText, 'r', 194, 220);
    stage.appear(0.2, ['m', ...myth], { stagger: 0.12 });
    stage.strike(2.5, 'm1').strike(2.8, 'm2').bad(2.5, 'm').wiggle(2.5, 'm');
    const strikes = ['m1-strike', 'm2-strike'];
    stage.focus(3.2, ['m', ...strikes, 'r', ...fact]);
    stage.unbad(4.2, ['m', ...strikes]);
    stage.appear(4.3, 'r', { rise: 0 }).good(4.3, 'r');
    stage.reveal(4.5, fact, { stagger: 0.5, duration: 0.8 });
  },
};
