// @spec:266-scenes-quantities
import { afterEach, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import base from '../../tokens/dist/css/tokens.css?raw';
import { defineCustomElements, observeRoot } from '../loader/index.js';
import { caption, changed } from './fixture.js';
import { examples } from './quantities-examples.js';
import { mountQuantities, stageSvg } from './quantities-fixture.js';

const label = 'تفسير طويل للمقارنة والمعلومات في الرسم المتحرك';
const repeat = <T>(count: number, entry: (index: number) => T) =>
  Array.from({ length: count }, (_, index) => entry(index));

const bounded = [
  {
    scenario: 'S2',
    id: 'big-number',
    counts: [2, 6],
    data: (count: number) => ({
      question: label,
      value: -12345678.289,
      unit: label,
      factors: repeat(count, () => label),
      operators: repeat(count - 1, () => '×'),
    }),
  },
  {
    scenario: 'S9',
    id: 'unit-chart',
    counts: [2, 40],
    data: (total: number) => ({
      marked: label,
      rest: label,
      total,
      markedCount: total - 1,
    }),
  },
  {
    scenario: 'S16',
    id: 'scale-ladder',
    counts: [2, 6],
    data: (count: number) => ({
      rungs: repeat(count, (index) => ({ size: String(10 ** index), label })),
    }),
  },
  {
    scenario: 'S23',
    id: 'aggregate',
    counts: [2, 8],
    data: (count: number) => ({
      values: repeat(count, (index) => -1000 + index / 2),
      label,
      result: `${label} {n}`,
    }),
  },
  {
    scenario: 'S30',
    id: 'distribution',
    counts: [2, 30],
    data: (count: number) => ({
      binCount: count === 2 ? 2 : 8,
      samples: repeat(count, (index) => (index === count - 1 ? 1 : 0)),
      axis: repeat(count === 2 ? 2 : 6, () => label),
      outlier: label,
      note: label,
    }),
  },
  {
    scenario: 'S37',
    id: 'relationship',
    counts: [2, 10],
    data: (count: number) => ({
      points: repeat(count, (index) => ({ x: index / (count - 1), y: index / (count - 1) })),
      x: label,
      y: label,
      outlierPoint: { x: 1, y: 0.1 },
      shift: -0.75,
      outlier: label,
      note: label,
    }),
  },
];

afterEach(() => {
  document.body.replaceChildren();
});

for (const { scenario, id, counts, data } of bounded) {
  it.each(counts)(`${scenario} keeps ${id} labels in a 320px stage for %i items`, async (count) => {
    const example = examples.find((scene) => scene.id === id);
    if (!example) throw new Error(`Missing example for ${id}`);
    const words = id === 'scale-ladder' ? repeat(count, () => label) : example.input.say;
    const times =
      id === 'scale-ladder'
        ? count === 2
          ? [2.999, 6]
          : [1.799, 3.599, 5.399, 7.199, 8.999, 10.8]
        : example.profile.times;
    example.define();
    const parent = document.createElement('section');
    parent.dir = 'rtl';
    parent.lang = 'ar';
    parent.style.inlineSize = '320px';
    parent.style.setProperty('--ki-scene-font-scale', '3');
    const style = document.createElement('style');
    style.textContent = base;
    document.body.append(style, parent);
    const scene = await mountQuantities(
      `ki-scene-${id}`,
      { type: id, data: data(count), say: words },
      parent,
    );
    for (const [index, time] of times.entries()) {
      await scene.seek(time);
      const svg = stageSvg(scene);
      const bounds = svg.getBoundingClientRect();
      expect(caption(scene)).toBe(words[index]);
      const text = [...svg.querySelectorAll('text')].filter(
        (node) => Number(getComputedStyle(node.closest('[part]') ?? node).opacity) > 0.99,
      );
      expect(text.length > 0 || ['unit-chart', 'aggregate', 'distribution'].includes(id)).toBe(
        true,
      );
      for (const node of text) {
        const rect = node.getBoundingClientRect();
        expect(rect.left).toBeGreaterThanOrEqual(bounds.left - 1);
        expect(rect.right).toBeLessThanOrEqual(bounds.right + 1);
        expect(rect.top).toBeGreaterThanOrEqual(bounds.top - 1);
        expect(rect.bottom).toBeLessThanOrEqual(bounds.bottom + 1);
      }
    }
  });
}

it('registers the six Quantities tags through the generated loader', async () => {
  const wrapper = document.createElement('section');
  document.body.append(wrapper);
  const root = wrapper.attachShadow({ mode: 'open' });
  await defineCustomElements();
  await observeRoot(root);
  for (const { id, input } of examples) {
    const tag = `ki-scene-${id}`;
    const scene = document.createElement(tag);
    Object.assign(scene, { spec: JSON.stringify(input), autoplay: false });
    root.append(scene);
    await customElements.whenDefined(tag);
    await changed(() => caption(scene) === input.say[0]);
    expect(stageSvg(scene).getAttribute('viewBox')).toBe('0 0 640 360');
  }
});
