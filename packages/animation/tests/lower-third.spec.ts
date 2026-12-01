// @spec:273-scenes-video-systems
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/lower-third/card/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/lower-third.js';
import { sampleStage } from './fixtures/stage-svg.js';

it('S8 S9 grows the accent, wipes the name and role in order and leaves the source in place', () => {
  const { svg, stage } = sampleStage(definition, input.data);
  const clip = (part: string) => {
    const id = svg.part(part).getAttribute('clip-path')?.slice(5, -1);
    return Number(
      svg
        .descendants()
        .find((node) => node.getAttribute('id') === id)
        ?.children[0]?.getAttribute('width'),
    );
  };
  stage.render(1.599);
  expect(svg.part('bar').getAttribute('height')).toBe('0');
  expect(clip('nb')).toBe(0);
  stage.render(3.199);
  expect(svg.part('bar').getAttribute('height')).toBe('66');
  expect(clip('nb')).toBe(268);
  expect(clip('rb')).toBe(0);
  stage.render(5.799);
  expect(clip('rb')).toBe(228);
  expect(svg.part('rb').getAttribute('y')).toBe('290');
  stage.render(7.4);
  expect(clip('nb')).toBe(0);
  expect(clip('rb')).toBe(0);
  expect(svg.part('bar').getAttribute('height')).toBe('0');
  expect(svg.part('note').children[0]?.textContent).toBe('Sample name');

  const noNote = sampleStage(definition, { name: 'W'.repeat(60), role: 'W'.repeat(60) });
  noNote.stage.render(5.799);
  expect(noNote.svg.descendants().some((node) => node.getAttribute('part') === 'note')).toBe(false);
  for (const id of ['nt', 'rt']) {
    expect(
      noNote.svg
        .part(id)
        .descendants()
        .find((node) => node.localName === 'text')
        ?.textContent.endsWith('…'),
    ).toBe(true);
  }
});

it('S9 confines a 60-character source note to the unobstructed HUD', () => {
  const { svg, stage } = sampleStage(definition, { ...input.data, note: 'W'.repeat(60) });
  stage.render(5.799);
  const note = svg.part('note').children.find((node) => node.localName === 'text');
  const textWidth = (note?.textContent.length ?? 0) * 6;
  expect(note?.textContent).toMatch(/^W+…$/u);
  expect(Number(note?.getAttribute('x')) - textWidth).toBeGreaterThan(531);
  expect(svg.part('rt').children[0]?.style['fill']).toBe('var(--_scene-on-ink)');
});

it('S10 diagnoses all invalid lower-third fields and accepts an omitted note', () => {
  const result = validateScene(definition.descriptor, {
    ...input,
    data: { name: 7, color: 'red' },
    say: ['Only one'],
  });
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['unknown-field', 'data.color'],
    ['type', 'data.name'],
    ['required', 'data.role'],
    ['caption-count', 'say'],
  ]);
  expect(
    validateScene(definition.descriptor, {
      ...input,
      data: { name: 'Ana Ruiz', role: 'Platform engineer' },
    }).ok,
  ).toBe(true);
});
