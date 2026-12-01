// @spec:272-scenes-code-ai
import { defineCustomElement } from '../dist/components/ki-scene-trace.js';
import { example } from '../src/components/ki-scene-trace/gallery.js';
import { definition } from '../src/scenes/trace.js';
import { runCodeAiSceneTests } from './code-ai-scene-fixture.js';

const repeated = (count: number) =>
  Array.from({ length: count }, (_, i) => `W${String(i)}${'W'.repeat(58)}`);

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [2, 6].map((count) => ({
    ...example.data,
    code: repeated(count),
    vars: repeated(count),
    snapshots: Array.from({ length: 4 }, (_, line) => ({
      line: Math.min(line, count - 1),
      values: repeated(count),
    })),
  })),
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
