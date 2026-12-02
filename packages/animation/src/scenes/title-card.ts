import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface TitleCardData {
  readonly number: string;
  readonly kicker: string;
  readonly title: readonly string[];
}

const text = { kind: 'text', required: true, min: 1, max: 60, nonblank: true } as const;

export const definition: SceneDefinition<TitleCardData> = {
  descriptor: {
    id: 'title-card',
    name: 'Chapter card',
    family: 'video-pieces',
    question: 'Where are we in the video?',
    use: 'To open a chapter with a number, kicker and two-line title.',
    avoid: 'For content that needs an explanation.',
    fields: {
      number: { ...text, target: { pattern: 'n', slot: 'text' } },
      kicker: { ...text, target: { pattern: 'k', slot: 'text' } },
      title: { kind: 'list', min: 2, max: 2, required: true, item: text },
    },
    parts: [
      { pattern: 'n' },
      { pattern: 'k' },
      { pattern: 't1' },
      { pattern: 't2' },
      { pattern: 'r' },
    ],
    schedule: {
      profile: {
        duration: 6,
        steps: [
          [0, 'The chapter number comes in...'],
          [1.6, '...the title writes itself...'],
          [3.6, '...and a line closes the card.'],
        ],
      },
    },
  },
  build(stage, data) {
    stage.text({
      id: 'n',
      x: 64,
      y: 230,
      width: 194,
      height: 184,
      text: data.number,
      size: 150,
      weight: 500,
      family: 'display',
      ink: 'accent-text',
      anchor: 'start',
      hidden: true,
    });
    stage.text({
      id: 'k',
      x: 268,
      y: 128,
      width: 312,
      height: 32,
      text: data.kicker,
      size: 15,
      weight: 600,
      ink: 'ink-muted',
      anchor: 'start',
      hidden: true,
    });
    data.title.forEach((line, index) => {
      stage.text({
        id: `t${String(index + 1)}`,
        ...(captureTextLayout ? { sourcePath: `data.title[${String(index)}]` } : {}),
        x: 268,
        y: 178 + 44 * index,
        width: 340,
        height: 44,
        text: line,
        size: 40,
        weight: 500,
        family: 'display',
        anchor: 'start',
        words: true,
        hidden: true,
      });
    });
    stage.line({ id: 'r', d: 'M268 252H580', ink: 'mark', weight: 2, hidden: true });

    stage.appear(0.2, 'n', { rise: 24, duration: 0.8 });
    stage.appear(0.6, 'k', { rise: 0 });
    stage.write(1.7, 't1', { duration: 0.8 });
    stage.write(2.5, 't2', { duration: 0.6 });
    stage.draw(3.7, 'r', { duration: 0.9 });
  },
};
