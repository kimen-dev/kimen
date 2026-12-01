// @spec:272-scenes-code-ai
import { defineCustomElement } from '../dist/components/ki-scene-agent-loop.js';
import { example } from '../src/components/ki-scene-agent-loop/gallery.js';
import { definition } from '../src/scenes/agent-loop.js';
import { runCodeAiSceneTests } from './code-ai-scene-fixture.js';

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [1, 60].map((length) => {
    const text = 'W'.repeat(length);
    return {
      ask: text,
      model: text,
      tool: text,
      callTitle: text,
      call: text,
      resultTitle: text,
      result: text,
      answer: text,
      verbs: [text, text],
      note: text,
    };
  }),
  invalid: { ...example.data, result: 'x'.repeat(61), verbs: ['returns'] },
  errors: ['data.result is longer than 60 characters', 'data.verbs needs 2 items (got 1)'],
  landmarks: ['u', 'call', 'res', 'anst'],
  theme: ['u', 'mo', 'mark'],
  titles: [
    'S31 plays every caption and completes its sequence',
    'S32 fits the minimum and maximum inputs at the held frames',
    'S33 clears invalid replacements and reports all issues',
    'S34 exposes the scene name, live captions, and held steps',
    'S35 advances with Space and keeps visible focus',
    'S36 changes only the overridden part',
  ],
});
