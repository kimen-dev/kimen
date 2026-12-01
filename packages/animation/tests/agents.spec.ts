// @spec:273-scenes-video-systems
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/agents/card/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/agents.js';
import { sampleStage } from './fixtures/stage-svg.js';

it('S22 S23 reproduces reflected agents and the sampled curve after a backward seek', () => {
  const { svg, stage } = sampleStage(definition, input.data);
  const agents = svg
    .part('sim')
    .descendants()
    .filter((node) => node.localName === 'circle');
  expect(agents).toHaveLength(50);
  stage.render(1.799);
  expect(new Set(agents.map((agent) => agent.style['fill'])).size).toBe(1);
  const initial = agents.map((agent) => agent.getAttribute('cx'));
  stage.render(3.399);
  expect(new Set(agents.map((agent) => agent.style['fill'])).size).toBeGreaterThan(1);
  const early = svg.part('curve').getAttribute('d') ?? '';
  stage.render(9.2);
  expect(svg.part('curve').getAttribute('d')?.length).toBeGreaterThan(early.length);
  for (const agent of agents) {
    expect(Number(agent.getAttribute('cx'))).toBeGreaterThanOrEqual(49);
    expect(Number(agent.getAttribute('cx'))).toBeLessThanOrEqual(371);
    expect(Number(agent.getAttribute('cy'))).toBeGreaterThanOrEqual(49);
    expect(Number(agent.getAttribute('cy'))).toBeLessThanOrEqual(311);
  }
  expect(svg.part('note').children[0]?.textContent).toBe('Sample simulation');
  stage.render(1.799);
  expect(agents.map((agent) => agent.getAttribute('cx'))).toEqual(initial);

  const long = 'W'.repeat(60);
  const noNote = sampleStage(definition, { chart: long, legend: [long, long, long] });
  noNote.stage.render(6.199);
  for (const id of ['ylab', 'lg0', 'lg1', 'lg2']) {
    expect(
      noNote.svg
        .part(id)
        .children.find((node) => node.localName === 'text')
        ?.textContent.endsWith('…'),
    ).toBe(true);
  }
  expect(noNote.svg.descendants().some((node) => node.getAttribute('part') === 'note')).toBe(false);
});

it('S22 maps each changing agent state to the legend without using its fill', () => {
  const { svg, stage } = sampleStage(definition, input.data);
  const signature = (node: ReturnType<typeof sampleStage>['svg']) =>
    node.children.find((shape) => shape.localName === 'path')?.getAttribute('d') ?? '';
  const states = [0, 1, 2].map((index) => signature(svg.part(`lgd${String(index)}`)));
  expect(new Set(states).size).toBe(3);
  const cues = [
    { time: 1.799, counts: [50, 0, 0], curveEnd: 'L444.7 289.0' },
    { time: 3.399, counts: [42, 8, 0], curveEnd: 'L477.3 185.5' },
    { time: 6.199, counts: [29, 13, 8], curveEnd: 'L534.5 122.2' },
    { time: 9.2, counts: [26, 1, 23], curveEnd: 'L610.0 276.9' },
  ];
  for (const { time, counts, curveEnd } of cues) {
    stage.render(time);
    const agents = svg.part('sim').children.map(signature);
    expect(agents).toHaveLength(50);
    expect(states.map((state) => agents.filter((mark) => mark === state).length)).toEqual(counts);
    expect(svg.part('curve').getAttribute('d')?.endsWith(curveEnd)).toBe(true);
  }
});

it('S24 diagnoses all invalid labels and accepts a missing source note', () => {
  const result = validateScene(definition.descriptor, {
    ...input,
    data: { legend: ['Healthy', 'Infected'], chart: 7, note: 73 },
    say: ['Only one'],
  });
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['type', 'data.chart'],
    ['list-length', 'data.legend'],
    ['type', 'data.note'],
    ['caption-count', 'say'],
  ]);
  expect(
    validateScene(definition.descriptor, {
      ...input,
      data: { chart: 'Active', legend: input.data.legend },
    }).ok,
  ).toBe(true);
});
