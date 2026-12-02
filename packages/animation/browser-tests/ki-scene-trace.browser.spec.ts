// @spec:272-scenes-code-ai
import { defineCustomElement } from '../dist/components/ki-scene-trace.js';
import { example } from '../src/components/ki-scene-trace/gallery.js';
import { definition } from '../src/scenes/trace.js';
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
      vars: repeated(count),
      snapshots: Array.from({ length: 4 }, (_, line) => ({
        line: Math.min(line, lines - 1),
        values: repeated(count),
      })),
    })),
  ),
  checkFrame(frame, data, step) {
    const codePanel = frame.box('code');
    const varsPanel = frame.box('vars');
    const code = data.code.map((_, index) => frame.text(`lc${String(index)}`));
    for (const bounds of code) inside(bounds, codePanel);
    separates(code);
    const snapshot = data.snapshots[Math.min(step, 3)];
    if (!snapshot) throw new Error('Missing test snapshot');
    if (step < 4) {
      const active = code[snapshot.line];
      if (!active) throw new Error('Missing active line');
      inside(active, frame.box('cur'));
      frame.hidden('out');
    } else {
      frame.hidden('cur');
      inside(frame.text('out', data.output), frame.box('outb'));
    }
    const names = ['vt', 'vp', 'v2', 'v3', 'v4', 'v5'];
    const values = snapshot.values.flatMap((value, index) => {
      const name = names[index] ?? '';
      const id = `v${String(index)}s${String(Math.min(step, 3))}`;
      if (!value) {
        frame.hidden(id);
        return [];
      }
      return [frame.text(name), frame.text(id, value.length < 10 ? value : undefined)];
    });
    for (const bounds of values) inside(bounds, varsPanel);
    separates(values);
  },
  invalid: {
    ...example.data,
    snapshots: [{ line: 12, values: ['1', '2', '3'] }, ...example.data.snapshots.slice(1)],
  },
  errors: [
    'data.snapshots[0].line must index a supplied code line',
    'data.snapshots[0].values needs one value per variable',
  ],
  landmarks: ['v0s0', 'v0s1', 'v0s2', 'v0s3', 'out'],
  theme: ['code', 'vars', 'node-muted'],
  titles: [
    'S7 plays every caption and completes its sequence',
    'S8 fits the minimum and maximum inputs at the held frames',
    'S9 clears invalid replacements and reports all issues',
    'S10 exposes the scene name, live captions, and held steps',
    'S11 advances with Space and keeps visible focus',
    'S12 changes only the overridden part',
  ],
});
