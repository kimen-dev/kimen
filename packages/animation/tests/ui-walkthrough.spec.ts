// @spec:273-scenes-video-systems
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/ui-walkthrough/card/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/ui-walkthrough.js';
import { sampleStage } from './fixtures/stage-svg.js';

it('S15 S16 visits the third menu item, then the switch, before holding the confirmation', () => {
  const { svg, stage } = sampleStage(definition, input.data);
  stage.render(1.599);
  expect(svg.part('h1').style['opacity']).toBe('1');
  expect(svg.part('cur').getAttribute('transform')).toBe('translate(430 290)');
  stage.render(3.799);
  expect(svg.part('cur').getAttribute('transform')).toBe('translate(112 156)');
  expect(svg.part('h1').style['opacity']).toBe('0');
  expect(svg.part('h2').style['opacity']).toBe('1');
  expect(svg.part('m2').children[0]?.getAttribute('y')).toBe('158');
  stage.render(6.199);
  expect(svg.part('cur').getAttribute('transform')).toBe('translate(522 150)');
  expect(svg.part('kn').getAttribute('transform')).toBe('translate(24 0)');
  expect(svg.part('ok').style['opacity']).toBe('0');
  stage.render(8.6);
  expect(svg.part('ok').style['opacity']).toBe('1');
  expect(svg.part('ok').children[0]?.textContent).toBe('On');
  stage.render(3.799);
  expect(svg.part('kn').getAttribute('transform')).toBe('translate(0 0)');

  const longLabel = 'W'.repeat(60);
  const max = sampleStage(definition, {
    menu: [longLabel, longLabel, longLabel],
    screens: [longLabel, longLabel],
    setting: longLabel,
    done: longLabel,
  });
  max.stage.render(8.6);
  for (const id of ['m0', 'm1', 'm2', 'h1', 'h2', 'row', 'ok']) {
    const text = max.svg
      .part(id)
      .descendants()
      .find((node) => node.localName === 'text');
    expect(text?.textContent.endsWith('…')).toBe(true);
  }
});

it('S18 holds the complete off-state switch and preserves the menu label during zoom', () => {
  const { svg, stage } = sampleStage(definition, input.data, {
    dim: 0.72,
    minimumOpacity: 0.6,
  });
  stage.render(3.799);
  expect(svg.part('trk').style['opacity']).toBe('1');
  expect(svg.part('kn').style['opacity']).toBe('1');
  expect(svg.part('kn').getAttribute('transform')).toBe('translate(0 0)');
  expect(svg.part('trk').style['fill']).toBe('var(--_scene-connector)');
  stage.render(6.199);
  expect(svg.part('kn').getAttribute('transform')).toBe('translate(24 0)');
  expect(svg.part('trk').style['fill']).toBe('var(--_scene-accent)');
  expect(svg.part('m2').style['opacity']).toBe('1');
  expect(Number(svg.part('m1').style['opacity'])).toBeLessThan(1);
});

it('S17 diagnoses both mismatched list counts, the setting type and the caption count', () => {
  const result = validateScene(definition.descriptor, {
    ...input,
    data: {
      ...input.data,
      menu: ['Home', 'Settings'],
      screens: ['One', 'Two', 'Three'],
      setting: 23,
    },
    say: ['Only one'],
  });
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['list-length', 'data.menu'],
    ['list-length', 'data.screens'],
    ['type', 'data.setting'],
    ['caption-count', 'say'],
  ]);
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
});
