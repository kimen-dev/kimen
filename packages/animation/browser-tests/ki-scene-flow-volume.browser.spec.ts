// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import { defineCustomElement } from '../dist/components/ki-scene-flow-volume.js';
import profile from './fixtures/references/flow-volume/card/profile.json';
import example from './fixtures/references/flow-volume/card/spec.json';
import { mechanismContract, mountMechanism, paintStyles, stageOf } from './mechanism-fixture.js';

function variants() {
  return (
    [
      [2, 2],
      [2, 6],
      [6, 2],
      [6, 6],
    ] as const
  ).map(([rows, columns]) => {
    const labels = (side: string, count: number, amount: number) =>
      Array.from({ length: count }, (_, i) => `${side} ${String(i + 1)} ${String(amount)}`);
    return {
      input: {
        ...example,
        data: {
          ...example.data,
          sources: labels('Source', rows, columns),
          outcomes: labels('Outcome', columns, rows),
          links: Array.from({ length: rows }, () => Array<number>(columns).fill(1)),
        },
      },
      parts: [
        'l0',
        'r0',
        `lt${String(rows - 1)}`,
        `rt${String(columns - 1)}`,
        `f0-${String(columns - 1)}`,
      ],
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

it.each(['ltr', 'rtl'] as const)(
  'S23 preserves the %s label amount and the outline of each ribbon under a stroke override',
  async (direction) => {
    paintStyles(base);
    const parent = document.createElement('main');
    parent.dir = direction;
    document.body.append(parent);
    const name =
      direction === 'ltr'
        ? 'Bringing in many requests from the new search index'
        : 'الطلبات الآتية من نتيجة البحث الطويلة التي لا تظهر كاملة';
    const scene = await mountMechanism(
      {
        ...example,
        data: { ...example.data, sources: [`${name} 500`, ...example.data.sources.slice(1)] },
      },
      { parent },
    );
    await scene.goToStep(3);
    const svg = stageOf(scene);
    const label = svg.querySelector('[part="lt0"]');
    const labelBox = label?.getBoundingClientRect();
    const stageBox = svg.getBoundingClientRect();
    expect(label?.textContent).toContain('500');
    expect(label?.textContent).toContain('…');
    expect(labelBox?.left).toBeGreaterThanOrEqual(stageBox.left);
    expect(labelBox?.right).toBeLessThanOrEqual(stageBox.right);
    const bands = [...svg.querySelectorAll<SVGPathElement>('path[part^="f"]')];
    expect(bands).toHaveLength(6);
    const paint = () =>
      bands.map((band) => {
        const { x, y, width, height } = band.getBoundingClientRect();
        return {
          d: band.getAttribute('d'),
          fill: getComputedStyle(band).fill,
          stroke: getComputedStyle(band).stroke,
          bounds: [x, y, width, height],
        };
      });
    const before = paint();
    expect(before.every((band) => band.fill !== 'none' && band.stroke === 'none')).toBe(true);
    scene.style.setProperty('--ki-scene-stroke-connector', '3px');
    expect(getComputedStyle(svg).getPropertyValue('--_scene-stroke-connector').trim()).toBe('3px');
    expect(paint()).toEqual(before);
  },
);

it('S24 fails closed with unequal totals and the mismatched destination', async () => {
  paintStyles(base);
  const scene = await mountMechanism(
    {
      ...example,
      data: {
        ...example.data,
        outcomes: ['Purchase 121', 'Leave 880'],
        links: [
          [80, 420],
          [25, 275],
          [15, 185],
        ],
      },
    },
    { invalid: true },
  );
  const errors = [...(scene.shadowRoot?.querySelectorAll('[role="alert"] li') ?? [])].map(
    (node) => node.textContent,
  );
  expect(errors).toEqual([
    'data.outcomes must total the same amount as the sources',
    'data.outcomes[0] must match the total of the incoming bands',
  ]);
  expect(scene.shadowRoot?.querySelector('svg')).toBeNull();
});
