// @spec:272-scenes-code-ai
import { expect } from 'vitest';
import { defineCustomElement } from '../dist/components/ki-scene-call-stack.js';
import { example } from '../src/components/ki-scene-call-stack/gallery.js';
import { definition } from '../src/scenes/call-stack.js';
import { inside, runCodeAiSceneTests, separates } from './code-ai-scene-fixture.js';

const repeated = (count: number) =>
  Array.from({ length: count }, (_, i) => `W${String(i)}${'W'.repeat(58)}`);

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [2, 6].flatMap((lines) =>
    [2, 6].map((count) => ({
      ...example.data,
      code: repeated(lines),
      frames: repeated(count),
      returns: repeated(count - 1),
    })),
  ),
  checkFrame(frame, data, step) {
    const panel = frame.box('code');
    for (const [index] of data.code.entries()) inside(frame.text(`c${String(index)}`), panel);
    const frameCount = [2, data.frames.length, data.frames.length - 1, 1][step] ?? 0;
    const heading = frame.text('sh');
    const stack = data.frames.flatMap((_, index) => {
      const id = `f${String(index)}`;
      if (index >= frameCount) {
        frame.hidden(id);
        return [];
      }
      const bounds = frame.box(id);
      inside(frame.text(id), bounds);
      expect(bounds.bottom).toBeLessThan(heading.top + 0.5);
      return [bounds];
    });
    separates(stack);
    const delivered = step === 3 ? data.returns.length : step === 2 ? 1 : 0;
    const receipts = data.returns.flatMap((value, index) => {
      const id = `r${String(index)}`;
      if (index < delivered) return [frame.text(id, value.length < 10 ? value : undefined)];
      frame.hidden(id);
      return [];
    });
    separates([panel, ...receipts]);
  },
  invalid: { ...example.data, code: ['root'], returns: ['1'] },
  errors: [
    'data.code needs 2 to 6 items (got 1)',
    'data.returns needs one return per non-root frame',
  ],
  landmarks: ['f1', 'f3', 'f2', 'res'],
  theme: ['f0', 'f1', 'node'],
  titles: [
    'S13 plays every caption and completes its sequence',
    'S14 fits the minimum and maximum inputs at the held frames',
    'S15 clears invalid replacements and reports all issues',
    'S16 exposes the scene name, live captions, and held steps',
    'S17 advances with Space and keeps visible focus',
    'S18 changes only the overridden part',
  ],
});
