import { captureTextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface QuestionAnswerData {
  readonly question: readonly string[];
  readonly answer: readonly string[];
  readonly pause: string;
}

export const definition: SceneDefinition<QuestionAnswerData> = {
  descriptor: {
    id: 'question-answer',
    name: 'Question and answer',
    family: 'ideas-and-language',
    question: 'What is the answer to this question?',
    use: 'To ask a question and give the viewer time to think before the answer.',
    avoid: 'For a term definition or a misconception that needs correcting.',
    fields: {
      question: {
        kind: 'list',
        required: true,
        min: 2,
        max: 2,
        item: { kind: 'text', min: 1, max: 60, nonblank: true },
      },
      answer: {
        kind: 'list',
        required: true,
        min: 2,
        max: 2,
        item: { kind: 'text', min: 1, max: 60, nonblank: true },
      },
      pause: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'pz', slot: 'text' },
      },
    },
    parts: ['f', 'f1', 'f2', 'b', 'b1', 'b2', 'bar', 'pz'].map((pattern) => ({ pattern })),
    schedule: {
      profile: {
        duration: 7.4,
        steps: [
          [0, 'A question...'],
          [2, '...a moment to think...'],
          [4.8, '...and the answer: they weigh the same.'],
        ],
      },
    },
  },
  build(stage, data) {
    const face = (id: string, lines: readonly string[], answer: boolean) => {
      stage.box({ id, x: 150, y: 70, width: 340, height: 190, hidden: true });
      const ids = lines.map((text, index) => {
        const part = `${id}${String(index + 1)}`;
        const heading = answer && index === 0;
        stage.text({
          id: part,
          ...(captureTextLayout
            ? { sourcePath: `data.${answer ? 'answer' : 'question'}[${String(index)}]` }
            : {}),
          x: 320,
          y: 152 + index * (answer ? 36 : 34),
          text,
          family: 'display',
          weight: 500,
          size: heading ? 28 : 25,
          width: 300,
          height: 33,
          fit: 'shrink',
          hidden: true,
        });
        return part;
      });
      return [id, ...ids];
    };
    const front = face('f', data.question, false);
    const back = face('b', data.answer, true);
    stage.rect({
      id: 'bar',
      x: 220,
      y: 290,
      width: 0,
      height: 4,
      radius: 4,
      hidden: true,
    });
    stage.text({
      id: 'pz',
      x: 320,
      y: 318,
      text: data.pause,
      size: 14,
      weight: 450,
      width: 300,
      height: 24,
      fit: 'shrink',
      ink: 'ink-muted',
      hidden: true,
    });
    stage.appear(0.2, front, { stagger: 0.1 });
    stage.appear(2.1, 'pz', { rise: 0 }).appear(2.1, 'bar', { duration: 0, rise: 0 });
    stage
      .highlight(2.1, 'bar', { duration: 0 })
      .morph(2.1, 'bar', { width: 200 }, { duration: 2.5 });
    stage.exit(4.8, ['bar', 'pz'], { duration: 0.3 });
    stage.highlight(4.9, ['b', 'b1'], { duration: 0 });
    for (const [index, id] of front.entries()) {
      const match = back[index];
      if (match) stage.flip(4.9, id, match, { duration: 0.8 });
    }
  },
};
