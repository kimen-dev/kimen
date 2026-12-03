// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { Stage, type StageOptions } from '../src/engine/stage.js';
import { standaloneSvg } from '../src/storyboard/svg-document.js';
import { storyboardMeasurer, type StoryboardMeasure } from '../src/storyboard/text-measurer.js';
import { definition } from '../src/scenes/part-whole.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples['part-whole'];

it.each([min, card, max])('S2 derives held geometry for %j', (input) => {
  expect(validateScene(definition.descriptor, input).issues).toEqual([]);
  const data = input.data;
  const { part, stage } = paintScene(definition, data);
  expect(stage.steps).toHaveLength(input.say.length);
  const { steps, duration } = sceneSchedule(definition.descriptor, data);
  expect(duration).toBeGreaterThanOrEqual(6);
  expect(duration).toBeLessThanOrEqual(11);
  steps.forEach(([start], index) => {
    const length = (steps[index + 1]?.[0] ?? duration) - start;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-8);
    expect(length).toBeLessThanOrEqual(3);
  });
  expect(new Set(sceneParts(definition.descriptor)).size).toBeGreaterThan(0);
  const count = data.parts.length;
  stage.render(0);
  expect(part('w').style.opacity).toBe('0');
  stage.render(1.999);
  expect(part('w').getAttribute('width')).toBe('520');
  expect(part('tot').style.opacity).toBe('1');
  stage.render(4.399);
  expect(part('s0').getAttribute('transform')).not.toBe('translate(0 0)');
  stage.render(6.599);
  expect(part('n1').children.find((node) => node.localName === 'text')?.style.fill).toBe(
    'var(--_scene-accent-text)',
  );
  stage.render(stage.duration);
  const widths = data.parts.map((_, index) =>
    Number(part(`s${String(index)}`).getAttribute('width')),
  );
  expect(widths).toHaveLength(count);
  expect(widths.reduce((sum, width) => sum + width)).toBeCloseTo(520);
  let start = 60;
  data.parts.forEach(({ share }, index) => {
    const suffix = String(index);
    const segment = part(`s${suffix}`);
    const width = Number.parseFloat(share) * 5.2;
    expect(widths[index]).toBeCloseTo(Math.max(2, Math.min(518, width)));
    expect(Number(segment.getAttribute('x'))).toBeCloseTo(start);
    expect(segment.getAttribute('transform')).toBe('translate(0 0)');
    expect(segment.style.opacity).toBe('1');
    expect(
      part(`p${suffix}`).children.find(({ localName }) => localName === 'text')?.textContent,
    ).toBe(share);
    expect(part(`n${suffix}`).style.opacity).toBe('1');
    start += widths[index] ?? 0;
  });
  expect(start).toBeCloseTo(580);
  expect(part('tot2').style.opacity).toBe('1');
});

it('S3 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['percentage', 'data.parts[0].share'],
    ['share-total', 'data.parts'],
    ['caption-count', 'say'],
  ]);
});

it('S2 keeps a positive share visible below the coordinate resolution', () => {
  const input = {
    ...min,
    data: {
      ...min.data,
      parts: [
        { label: 'Rest', share: '99.99999999999999999%' },
        { label: 'Trace', share: '0.00000000000000001%' },
      ],
    },
  };
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const { stage, part } = paintScene(definition, input.data);
  stage.render(stage.duration);
  expect(Number(part('s1').getAttribute('width'))).toBeGreaterThanOrEqual(2);
  expect(
    Number(part('s0').getAttribute('width')) + Number(part('s1').getAttribute('width')),
  ).toBeCloseTo(520);
  expect(part('leader1').style.strokeDashoffset).toBe('0');
});

it('S43 fits the shipped Images label at the default font metrics', () => {
  const body = storyboardMeasurer('Instrument Sans');
  const mono = storyboardMeasurer('JetBrains Mono');
  const measure: StoryboardMeasure = (value, size, weight, font) =>
    (font === 'mono' ? mono : body)(value, size, weight);
  const { element } = standaloneSvg(card.say[1] ?? '', {}, measure);
  const options: StageOptions = {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 8,
    ease: (progress) => progress,
    measureText: measure,
  };
  new Stage(element, definition, card.data, options).render(4.399);
  expect(element.textContent).toContain('Render15%Images10%');
});
