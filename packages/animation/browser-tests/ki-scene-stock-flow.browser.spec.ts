// @spec:270-scenes-mechanisms-b
import { defineCustomElement } from '../dist/components/ki-scene-stock-flow.js';
import example from './fixtures/references/stock-flow/card/spec.json';
import { mechanismContract } from './mechanism-fixture.js';

function variants() {
  return [
    { input: example, parts: ['lvl', 'q', 'il', 'ol2', 'decrease'] },
    {
      input: {
        ...example,
        data: {
          ...example.data,
          inflow: 'In: 100000000 per minute',
          outflow: 'Out: 0 per minute',
          outflowAfter: 'Out: 200000000 per minute',
        },
      },
      parts: ['lvl', 'q', 'il', 'ol2', 'decrease'],
    },
  ];
}

mechanismContract({
  ids: ['S29', 'S30', 'S31', 'S32', 'S33', 'S34', 'S35'],
  name: 'Stock and flow',
  example,
  define: defineCustomElement,
  ends: [2.399, 5.199, 8.2],
  variants: variants(),
  invalid: {
    ...example,
    data: {
      ...example.data,
      outflow: 'Out: 15 an hour',
      outflowAfter: 'Out: 3 a minute',
      level: 'Queue',
    },
    say: [],
  },
  diagnostics: [
    'data.level must contain {n}',
    'data.outflow must use the same unit as the inflow',
    'data.outflowAfter must exceed the inflow, with the initial outflow below the inflow',
    'say needs 3 lines, one per step (got 0)',
  ],
  restyle: ['il', 'ol2', 'ink', 'fill'],
});
