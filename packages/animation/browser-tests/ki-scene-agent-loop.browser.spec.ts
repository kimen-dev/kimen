// @spec:272-scenes-code-ai
import { expect } from 'vitest';
import { defineCustomElement } from '../dist/components/ki-scene-agent-loop.js';
import { example } from '../src/components/ki-scene-agent-loop/gallery.js';
import { definition } from '../src/scenes/agent-loop.js';
import { inside, runCodeAiSceneTests, separates } from './code-ai-scene-fixture.js';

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
  checkFrame(frame, data, step) {
    const bounds = frame.scene.getBoundingClientRect();
    const boxLabels = [
      ['u', data.ask],
      ['mo', data.model],
      ['to', data.tool],
    ];
    if (step >= 1) boxLabels.push(['call', data.call]);
    else frame.hidden('call');
    if (step >= 2) boxLabels.push(['res', data.result]);
    else frame.hidden('res');
    const visible = boxLabels.map(([part, label]) => {
      const id = part ?? '';
      const box = frame.box(id);
      inside(frame.text(id, (label?.length ?? 0) <= 38 ? label : undefined), box);
      return box;
    });
    if (step >= 1) visible.push(frame.text('cl'));
    if (step >= 2) visible.push(frame.text('rl'));
    if (step === 3) {
      const box = frame.box('ans');
      inside(frame.text('anst', data.answer.length <= 38 ? data.answer : undefined), box);
      visible.push(box);
    } else frame.hidden('anst');
    visible.push(frame.text('cl2'), frame.text('rl2'));
    for (const item of visible) inside(item, bounds);
    separates(visible);
    for (const arrow of ['dn', 'up']) {
      const node = frame.shown(arrow);
      expect(node.querySelector('path[marker-end]')?.getAttribute('marker-end')).toMatch(/^url\(/u);
    }
  },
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
