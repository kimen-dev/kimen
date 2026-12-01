// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import { defineCustomElement } from '../dist/components/ki-scene-what-if.js';
import profile from './fixtures/references/what-if/card/profile.json';
import example from './fixtures/references/what-if/card/spec.json';
import { mechanismContract, mountMechanism, paintStyles, stageOf } from './mechanism-fixture.js';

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

it('S16 visibly distinguishes the closest supported values on opposite sides of the limit', async () => {
  paintStyles(base);
  const scene = await mountMechanism({
    ...example,
    data: {
      ...example.data,
      outputs: [
        { label: 'Before', limit: 'Limit 80%', value: 80.01 },
        { label: 'After', limit: 'Limit 80%', value: 79.99 },
      ],
    },
  });
  await scene.goToStep(3);
  const svg = stageOf(scene);
  for (const [index, value] of [
    [1, 80.01],
    [2, 79.99],
  ] as const) {
    expect(svg.querySelector(`[part="nv${String(index)}"]`)?.textContent).toBe(`${String(value)}%`);
    const bar = svg.querySelector(`[part="bar${String(index)}"]`);
    expect(Number(bar?.getAttribute('width'))).toBeCloseTo(value * 2.6, 8);
  }
  const warning = svg.querySelector('[part="warning"]');
  if (!warning) throw new Error('Missing threshold warning');
  expect(Number(getComputedStyle(warning).opacity)).toBe(1);
});

it('S17 rejects signed limits and over-precise values on the element', async () => {
  paintStyles(base);
  const scene = await mountMechanism(
    {
      ...example,
      data: {
        ...example.data,
        outputs: [
          { label: 'Before', limit: 'Limit - 80%', value: 80.001 },
          { label: 'After', limit: 'Limit 80%', value: 79.999 },
        ],
      },
    },
    { invalid: true },
  );
  const errors = [...(scene.shadowRoot?.querySelectorAll('[role="alert"] li') ?? [])].map(
    (node) => node.textContent,
  );
  expect(errors).toEqual([
    'data.outputs[0].limit must state one integer percentage from 1% to 99%',
    'data.outputs[0].value must have at most two decimal places',
    'data.outputs[1].value must have at most two decimal places',
  ]);
  expect(scene.shadowRoot?.querySelector('svg')).toBeNull();
});
