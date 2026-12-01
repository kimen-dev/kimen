// @spec:270-scenes-mechanisms-b
import { defineCustomElement } from '../dist/components/ki-scene-flow-volume.js';
import profile from './fixtures/references/flow-volume/card/profile.json';
import example from './fixtures/references/flow-volume/card/spec.json';
import { mechanismContract } from './mechanism-fixture.js';

function variants() {
  return [2, 6].map((count) => {
    const labels = (side: string) =>
      Array.from({ length: count }, (_, i) => `${side} ${String(i + 1)} ${String(count)}`);
    return {
      input: {
        ...example,
        data: {
          ...example.data,
          sources: labels('Source'),
          outcomes: labels('Outcome'),
          links: Array.from({ length: count }, () => Array<number>(count).fill(1)),
        },
      },
      parts: ['l0', 'r0', 'rt0', `rt${String(count - 1)}`, `f0-${String(count - 1)}`],
    };
  });
}

mechanismContract({
  ids: ['S22', 'S23', 'S24', 'S25', 'S26', 'S27', 'S28'],
  name: 'Flow of amounts',
  example,
  define: defineCustomElement,
  ends: profile.times,
  variants: variants(),
  invalid: {
    ...example,
    data: { sources: ['One 6', 'Two 4'], outcomes: ['Bad', 'Done 8'], links: [[0, 2]] },
    say: [],
  },
  diagnostics: [
    'data.links needs 2 to 6 items (got 1)',
    'data.outcomes[0] must end with a space and a positive integer amount',
    'data.links must have one row per source',
    'data.links[0] must total the source amount',
    'say needs 4 lines, one per step (got 0)',
  ],
  restyle: ['lt0', 'lt1', 'ink', 'fill'],
});
