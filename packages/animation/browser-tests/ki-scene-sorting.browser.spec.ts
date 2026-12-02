// @spec:272-scenes-code-ai
import { expect } from 'vitest';
import { defineCustomElement } from '../dist/components/ki-scene-sorting.js';
import { example } from '../src/components/ki-scene-sorting/gallery.js';
import { definition } from '../src/scenes/sorting.js';
import { runCodeAiSceneTests, separates } from './code-ai-scene-fixture.js';

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [{ values: ['-1.1', '2'] }, { values: ['-7', '16.12', '-20', '0', '77', '1', '77'] }],
  checkFrame(frame, data, step) {
    const bars = data.values.map((_, index) => frame.box(`b${String(index)}`));
    const labels = data.values.map((value, index) => frame.text(`t${String(index)}`, value));
    separates(bars);
    separates(labels);
    const order = data.values
      .map((value, index) => ({ value, index, x: labels[index]?.left ?? 0 }))
      .sort((a, b) => a.x - b.x);
    const expected = [...data.values];
    const passes = (expected.length === 2 ? [0, 1, 1] : [0, 2, 5, 6, 6])[step] ?? 0;
    for (let slot = 0; slot < passes; slot += 1) {
      let smallest = slot;
      for (let index = slot + 1; index < expected.length; index += 1) {
        if (Number(expected[index]) < Number(expected[smallest])) smallest = index;
      }
      [expected[smallest], expected[slot]] = [expected[slot] ?? '', expected[smallest] ?? ''];
    }
    expect(order.map(({ value }) => value)).toEqual(expected);
    const settled = step === (data.values.length === 2 ? 2 : 4) ? data.values.length : passes;
    for (const [slot, { index }] of order.entries()) {
      const id = `s${String(index)}`;
      if (slot < settled) frame.text(id, '✓');
      else frame.hidden(id);
    }
  },
  invalid: { values: ['x', '2', '3', '4', '5', '6', '7', '8'] },
  errors: ['data.values needs 2 to 7 items (got 8)', 'data.values[0] must be a decimal number'],
  landmarks: ['b0', 's5', 's3', 's4', 's2'],
  theme: ['b0', 'b1', 'mark'],
  titles: [
    'S19 plays every caption and completes its sequence',
    'S20 fits the minimum and maximum inputs at the held frames',
    'S21 clears invalid replacements and reports all issues',
    'S22 exposes the scene name, live captions, and held steps',
    'S23 advances with Space and keeps visible focus',
    'S24 changes only the overridden part',
  ],
});
