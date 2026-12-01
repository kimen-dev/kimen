// @spec:273-scenes-video-systems
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/title-card/card/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/title-card.js';
import { sampleStage } from './fixtures/stage-svg.js';

it('S1 S2 writes exactly two fitted lines beside the chapter number, then draws the rule', () => {
  const { stage, svg } = sampleStage(definition, input.data);
  stage.render(1.599);
  expect(svg.part('n').style['opacity']).toBe('1');
  expect(svg.part('t1').style['opacity']).toBe('0');
  stage.render(3.599);
  expect(
    svg
      .part('t1')
      .descendants()
      .filter((node) => node.localName === 'tspan')
      .map((node) => node.getAttribute('opacity')),
  ).toEqual(['1', '1', '1']);
  expect(svg.part('t2').style['opacity']).toBe('1');
  expect(svg.part('r').style['strokeDashoffset']).toBe('1');
  stage.render(6);
  expect(svg.part('r').getAttribute('d')).toBe('M268 252H580');
  expect(svg.part('r').style['strokeDashoffset']).toBe('0');

  const long = sampleStage(
    definition,
    { ...input.data, title: ['W'.repeat(60), 'W'.repeat(60)] },
    { fontScale: 3 },
  );
  long.stage.render(6);
  for (const id of ['t1', 't2']) {
    const fitted = long.svg
      .part(id)
      .descendants()
      .find((node) => node.localName === 'text');
    expect(fitted?.children.at(-1)?.textContent).toBe('…');
    expect(fitted?.getAttribute('x')).toBe('268');
  }
});

it('S3 diagnoses a line count, wrong kicker type and caption count in a single pass', () => {
  const invalid = validateScene(definition.descriptor, {
    ...input,
    data: { number: '02', kicker: 9, title: ['One'] },
    say: ['Only one'],
  });
  expect(invalid.issues.map(({ code, path }) => [code, path])).toEqual([
    ['type', 'data.kicker'],
    ['list-length', 'data.title'],
    ['caption-count', 'say'],
  ]);
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
});
