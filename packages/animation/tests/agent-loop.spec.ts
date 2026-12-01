// @spec:272-scenes-code-ai
import { expect, it } from 'vitest';

import { example } from '../src/components/ki-scene-agent-loop/gallery.js';
import { definition } from '../src/scenes/agent-loop.js';
import { paintScene } from './stage-fixture.js';

it.each([1, 38, 60])('S32 follows one round trip with labels of %i characters', (length) => {
  const payload = 'x'.repeat(length);
  const data = {
    ...example.data,
    ask: payload,
    call: payload,
    result: payload,
    verbs: [payload, payload] as const,
  };
  const { stage, part } = paintScene(definition, data, {
    measureText: (text, size) => ({ width: text.length * size * 0.5, lineHeight: size * 1.1 }),
  });
  stage.render(1.799);
  expect(part('u').style['opacity']).toBe('1');
  expect(part('call').style['opacity']).toBe('0');
  stage.render(2.95);
  const position = () =>
    (part('tk').getAttribute('transform') ?? '').slice(10, -1).split(' ').map(Number);
  expect(position()[0]).toBe(490);
  expect(position()[1]).toBeCloseTo(163);
  stage.render(4.65);
  expect(position()[0]).toBe(550);
  expect(position()[1]).toBeCloseTo(163);
  stage.render(8.6);
  expect(part('res').style['opacity']).toBe('1');
  expect(part('ans').style['opacity']).toBe('1');
  expect(part('anst').children.find((node) => node.localName === 'text')?.textContent).toBe(
    data.answer,
  );
});

it('S31 reveals each authored payload in order and reverses the marker’s direction', () => {
  const { stage, part } = paintScene(
    definition,
    { ...example.data, verbs: ['calls', 'returns'] },
    {
      measureText: (text, size) => ({ width: text.length * size * 0.5, lineHeight: size * 1.1 }),
    },
  );
  const items = ['u', 'call', 'res', 'anst'];
  const payloads = [example.data.ask, example.data.call, example.data.result, example.data.answer];
  for (const [step, time] of [1.799, 3.999, 5.999, 8.6].entries()) {
    stage.render(time);
    items.forEach((id, index) => {
      expect(part(id).style['opacity']).toBe(index <= step ? '1' : '0');
      expect(
        part(id)
          .children.filter((child) => child.localName === 'text')
          .map((child) => child.textContent)
          .join(' '),
      ).toBe(payloads[index]);
    });
  }
  expect(part('dn').children.some((row) => row.getAttribute('d') === 'M490 120V206')).toBe(true);
  expect(part('up').children.some((row) => row.getAttribute('d') === 'M550 206V120')).toBe(true);
});
