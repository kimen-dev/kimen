import { layout } from '../engine/layout.js';
import type { SceneDefinition } from '../engine/stage.js';

interface KeyPhraseData {
  readonly phrase: string;
  readonly keyword: number;
  readonly source?: string;
}

export const definition: SceneDefinition<KeyPhraseData> = {
  descriptor: {
    id: 'key-phrase',
    name: 'Key phrase',
    family: 'ideas',
    question: 'What is the one idea to remember?',
    use: 'To write a takeaway and keep one word in focus.',
    avoid: 'For a recap of several ideas or a term that needs a definition.',
    fields: {
      phrase: {
        kind: 'text',
        required: true,
        min: 1,
        max: 60,
        nonblank: true,
        target: { pattern: 'ph', slot: 'text' },
      },
      keyword: {
        kind: 'integer',
        required: true,
        min: 0,
        max: 59,
        target: { pattern: 'ph', slot: 'number' },
      },
      source: { kind: 'text', max: 60, target: { pattern: 'src', slot: 'text' } },
    },
    rules: [
      {
        kind: 'word-index',
        path: 'keyword',
        source: 'phrase',
        code: 'keyword-index',
        message: 'select a word in the phrase',
      },
    ],
    parts: [{ pattern: 'ph' }, { pattern: 'ul' }, { pattern: 'src' }],
    schedule: {
      profile: {
        duration: 6.8,
        steps: [
          [0, 'The phrase comes in with the voice.'],
          [2.6, 'The key word gets marked and stays.'],
          [4.6, 'That is the idea to remember.'],
        ],
      },
    },
  },
  build(stage, data) {
    layout.text(stage, {
      id: 'ph',
      x: 320,
      y: 186,
      text: data.phrase,
      family: 'display',
      size: 44,
      weight: 500,
      width: 500,
      height: 100,
      fit: 'shrink',
      words: true,
      hidden: true,
    });
    stage.write(0.2, 'ph', { duration: 2 });
    stage.highlightWord(2.7, 'ph', data.keyword, { duration: 0.5 });
    stage.underlineWord(2.8, 'ph', data.keyword, 'ul', { duration: 0.6 });
    if (data.source?.trim()) {
      layout.text(stage, {
        id: 'src',
        x: 320,
        y: 250,
        text: data.source,
        size: 15,
        weight: 450,
        width: 500,
        height: 36,
        fit: 'shrink',
        ink: 'ink-muted',
        hidden: true,
      });
      stage.appear(4.7, 'src');
    }
  },
};
