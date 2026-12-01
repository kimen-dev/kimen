// @spec:270-scenes-mechanisms-b
import { defineCustomElement } from '../dist/components/ki-scene-what-if.js';
import profile from './fixtures/references/what-if/card/profile.json';
import example from './fixtures/references/what-if/card/spec.json';
import { mechanismContract } from './mechanism-fixture.js';

function variants() {
  const panels = (value: number, limit: number, after: number) => [
    {
      label: 'A very long output description for the first case',
      value,
      limit: `Limit ${String(limit)}%`,
    },
    {
      label: 'An equally long description after intervention',
      value: after,
      limit: `Limit ${String(limit)}%`,
    },
  ];
  return [
    [2, 1, 0],
    [100, 99, 98],
  ].map(([value = 0, limit = 0, after = 0]) => ({
    input: { ...example, data: { ...example.data, outputs: panels(value, limit, after) } },
    parts: ['kn', 'warning', 'lim1', 'lim2', 'nv2'],
  }));
}

mechanismContract({
  ids: ['S15', 'S16', 'S17', 'S18', 'S19', 'S20', 'S21'],
  name: 'What if',
  example,
  define: defineCustomElement,
  ends: profile.times,
  variants: variants(),
  invalid: {
    ...example,
    data: {
      ...example.data,
      ticks: [],
      outputs: [
        { label: 'Before', limit: '80%', value: 15 },
        { label: 'After', limit: 'no limit', value: 150 },
      ],
    },
    say: [],
  },
  diagnostics: [
    'data.ticks needs 3 items (got 0)',
    'data.outputs[1].value must be at most 100',
    'data.outputs[0].value must start at or below its limit when halved and finish above it',
    'data.outputs[1].limit must state one integer percentage from 1% to 99%',
    'say needs 4 lines, one per step (got 0)',
  ],
  restyle: ['pl1', 'pl2', 'ink-muted', 'fill'],
});
