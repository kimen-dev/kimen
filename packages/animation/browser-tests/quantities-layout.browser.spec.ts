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
      samples: repeat(count, (index) => (index === 0 ? 1 : count === 2 ? 0 : 0.9)),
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
      shift: -1,
      outlier: label,
      note: label,
    }),
  },
];

function visible(svg: SVGSVGElement, selector: string): SVGGraphicsElement[] {
  return [...svg.querySelectorAll<SVGGraphicsElement>(selector)].filter((element) => {
    const owner = element.closest('[part]') ?? element;
    const paint = getComputedStyle(element);
    return (
      Number(getComputedStyle(owner).opacity) > 0.99 &&
      Number.parseFloat(paint.strokeDashoffset) !== 1 &&
      // The trend is hidden in the scatter-only first beat by stroke opacity.
      (paint.fill !== 'none' || Number(paint.strokeOpacity) > 0.99)
    );
  });
}

function bounds(element: SVGGraphicsElement): DOMRect {
  return element.getBoundingClientRect();
}

function noIntersections(elements: readonly SVGGraphicsElement[]): void {
  for (const [index, a] of elements.entries()) {
    const first = bounds(a);
    for (const b of elements.slice(index + 1)) {
      const second = bounds(b);
      const x = Math.min(first.right, second.right) - Math.max(first.left, second.left);
      const y = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
      expect(
        Math.min(x, y),
        `${a.closest('[part]')?.getAttribute('part') ?? a.localName} / ${b.closest('[part]')?.getAttribute('part') ?? b.localName}`,
      ).toBeLessThanOrEqual(0.5);
    }
  }
}

function expectLayout(id: string, svg: SVGSVGElement, step: number, count: number): void {
  switch (id) {
    case 'big-number': {
      const cards = visible(svg, '[part^="c"] rect');
      const labels = visible(svg, '[part^="c"] text');
      const signs = visible(svg, '[part^="x"] text');
      expect(cards).toHaveLength(step >= 2 ? count : 0);
      expect(labels).toHaveLength(cards.length);
      expect(signs).toHaveLength(step >= 2 ? count - 1 : 0);
      noIntersections([...cards, ...signs]);
      for (const [index, sign] of signs.entries()) {
        const left = cards[index];
        const right = cards[index + 1];
        if (!left || !right) throw new Error('Expected factors on both sides of each sign');
        expect(bounds(sign).left).toBeGreaterThan(bounds(left).right);
        expect(bounds(sign).right).toBeLessThan(bounds(right).left);
      }
      break;
    }
    case 'unit-chart': {
      const people = visible(svg, 'g[part^="p"]');
      const labels = visible(svg, '[part="t1"] text, [part="t2"] text');
      const rings = visible(svg, 'path[part^="mark-ring-"]');
      expect(people).toHaveLength(count);
      expect(people.every((person) => person.querySelectorAll('circle, path').length === 2)).toBe(
        true,
      );
      expect(rings).toHaveLength(step === 1 ? count - 1 : 0);
      expect(labels).toHaveLength(step >= 2 ? 2 : 0);
      noIntersections([...people, ...labels]);
      if (step >= 2) {
        const middle = bounds(svg).left + bounds(svg).width / 2;
        expect(people.filter((person) => bounds(person).right < middle)).toHaveLength(count - 1);
        expect(people.filter((person) => bounds(person).left > middle)).toHaveLength(1);
      }
      break;
    }
    case 'scale-ladder': {
      const labels = visible(svg, 'text');
      expect(labels.map((label) => label.closest('[part]')?.getAttribute('part'))).toEqual([
        `a${String(step)}`,
        `b${String(step)}`,
      ]);
      noIntersections(labels);
      const [size, object] = labels;
      if (!size || !object) throw new Error('Missing scale or object label');
      // The card stacks the size above the object label. S16 keeps that
      // separation even at enlarged type sizes and both supported count limits.
      expect(bounds(size).bottom).toBeLessThan(bounds(object).top);
      const frames = visible(svg, 'path[part^="q"]');
      expect(frames).toHaveLength(count);
      const active = frames[step];
      const cameraZoom = (active?.getScreenCTM()?.a ?? 0) / (svg.getScreenCTM()?.a ?? 1);
      expect((active?.getBBox().width ?? 0) * cameraZoom).toBeCloseTo(140, 2);
      break;
    }
    case 'aggregate': {
      const dots = visible(svg, 'circle[part^="d"]');
      expect(dots).toHaveLength(count);
      noIntersections(dots);
      const top = dots.map((dot) => bounds(dot).top);
      if (step < 3) expect(Math.max(...top) - Math.min(...top)).toBeGreaterThan(0.01);
      else {
        const line = svg.querySelector<SVGPathElement>('path[part="mean"]');
        if (!line) throw new Error('Missing mean line');
        const mean = line.getPointAtLength(0).y;
        for (const dot of dots) {
          if (!(dot instanceof SVGCircleElement)) throw new Error('Expected a value dot');
          // S23 says every center reaches the mean line in stage units.
          // Firefox rounds independent screen rectangles to layout subpixels.
          const move = dot.transform.baseVal.getItem(0).matrix;
          expect(dot.cy.baseVal.value + move.f).toBeCloseTo(mean, 3);
        }
      }
      const deviations = visible(svg, 'rect[part^="r"]').filter((rect) => bounds(rect).height > 0);
      expect(deviations).toHaveLength(step === 2 ? count : 0);
      expect(visible(svg, '[part="ml"] text')).toHaveLength(step > 0 ? 1 : 0);
      // The fifth card beat displays the single result; the number writer puts
      // the part on the SVG text itself.
      expect(visible(svg, 'text[part="big"]')).toHaveLength(step === 4 ? 1 : 0);
      break;
    }
    case 'distribution': {
      const dots = visible(svg, 'circle[part^="d"]');
      const ticks = visible(svg, '[part^="tk"] text');
      expect(dots).toHaveLength(count);
      expect(ticks).toHaveLength(step === 0 ? 0 : count === 2 ? 2 : 6);
      noIntersections(dots);
      noIntersections(ticks);
      const horizontal = new Set(dots.map((dot) => Math.round(bounds(dot).left)));
      expect(horizontal.size).toBe(step === 0 ? count : count === 2 ? 2 : 1);
      if (step === 3) {
        const leader = visible(svg, '[part="co-line"]')[0];
        const callout = visible(svg, '[part="co"] text')[0];
        if (!leader || !callout) throw new Error('Expected a leader and callout');
        expect(bounds(leader).bottom).toBeLessThan(Math.min(...dots.map((dot) => bounds(dot).top)));
        noIntersections([...dots, callout]);
      }
      break;
    }
    case 'relationship': {
      const dots = visible(svg, 'circle[part^="p"], circle[part="o"]');
      const axes = visible(svg, 'path[part="ax"]')[0];
      if (!axes) throw new Error('Missing axes');
      expect(dots).toHaveLength(count + 1);
      noIntersections(dots);
      const plot = bounds(axes);
      for (const dot of dots) {
        const point = bounds(dot);
        expect(point.left).toBeGreaterThanOrEqual(plot.left - 0.1);
        expect(point.right).toBeLessThanOrEqual(plot.right + 0.1);
        expect(point.top).toBeGreaterThanOrEqual(plot.top - 0.1);
        expect(point.bottom).toBeLessThanOrEqual(plot.bottom + 0.1);
      }
      expect(visible(svg, '[part="lx"] text, [part="ly"] text')).toHaveLength(2);
      const trend = svg.querySelector('path[part="tr"]');
      if (!trend) throw new Error('Missing trend line');
      expect(Number(getComputedStyle(trend).strokeOpacity)).toBe(step === 0 ? 0 : 1);
      expect(visible(svg, '[part="tr"]')).toHaveLength(step > 0 ? 1 : 0);
      expect(visible(svg, '[part="co"] text')).toHaveLength(step === 3 ? 1 : 0);
      break;
    }
  }
}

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
      expectLayout(id, svg, index, count);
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
