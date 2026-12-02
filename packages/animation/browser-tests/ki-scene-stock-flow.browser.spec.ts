// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import { defineCustomElement } from '../dist/components/ki-scene-stock-flow.js';
import example from './fixtures/references/stock-flow/card/spec.json';
import { mechanismContract, mountMechanism, paintStyles, stageOf } from './mechanism-fixture.js';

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

it.each(['ltr', 'rtl'] as const)(
  'S30 keeps the held quantity inside the stage with a long %s level label',
  async (direction) => {
    paintStyles(base);
    const parent = document.createElement('main');
    parent.dir = direction;
    document.body.append(parent);
    const level =
      direction === 'ltr'
        ? 'Current amount of queued requests waiting for everyone: {n}'
        : 'عدد الطلبات الموجودة الآن في قائمة الانتظار الطويلة جدا {n}';
    const scene = await mountMechanism(
      { ...example, data: { ...example.data, level } },
      { parent },
    );
    const svg = stageOf(scene);
    const box = svg.getBoundingClientRect();
    for (const [step, amount] of [4, 18, 5].entries()) {
      await scene.goToStep(step);
      const label = svg.querySelector('[part="q"]');
      expect(label?.textContent).toContain(String(amount));
      expect(label?.textContent).toContain('…');
      expect(label?.getAttribute('aria-label')).toBe(level.replace('{n}', String(amount)));
      expect(label?.getBoundingClientRect().left).toBeGreaterThanOrEqual(box.left);
      expect(label?.getBoundingClientRect().right).toBeLessThanOrEqual(box.right);
    }
  },
);

it('S31 rejects a signed rate on the element', async () => {
  paintStyles(base);
  const scene = await mountMechanism(
    {
      ...example,
      data: { ...example.data, outflow: 'Out: - 6 a minute' },
    },
    { invalid: true },
  );
  expect(scene.shadowRoot?.querySelector('[role="alert"] li')?.textContent).toBe(
    'data.outflow must state one nonnegative integer rate and its unit',
  );
  expect(scene.shadowRoot?.querySelector('svg')).toBeNull();
});
