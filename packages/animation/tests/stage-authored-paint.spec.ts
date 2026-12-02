import { expect, it, vi } from 'vitest';

import { paintPrimitives } from './stage-fixture.js';

it('aligns and fits code with the same font used to measure it', () => {
  const measureText = vi.fn((text: string, size: number) => ({
    width: text.length * size,
    lineHeight: size,
  }));
  const { stage, part } = paintPrimitives(
    (writer) => {
      writer.text({
        id: 'line',
        x: 25,
        y: 38,
        text: 'abcd',
        width: 30,
        size: 10,
        anchor: 'start',
        family: 'mono',
      });
    },
    { direction: 'rtl', measureText },
  );
  stage.render(0);
  expect(measureText).toHaveBeenCalledWith('abcd', 10, 600, 'mono');
  const text = part('line').children.find((node) => node.localName === 'text');
  expect(text?.getAttribute('text-anchor')).toBe('end');
  expect(text?.textContent).toBe('ab…');
  expect(text?.style['fontFamily']).toContain('--ki-scene-font-mono');
});

it('paints muted panels, marked requests and legible travelling labels', () => {
  const { stage, part } = paintPrimitives((writer) => {
    writer.box({ id: 'panel', x: 10, y: 10, width: 80, height: 45, fill: 'node-muted' });
    writer.box({
      id: 'request',
      x: 100,
      y: 10,
      width: 100,
      height: 45,
      fill: 'mark',
      label: 'Request',
    });
    writer.token({ id: 'value', label: '42' });
    writer.place(0, 'value', 30, 50);
  });
  stage.render(0);
  expect(part('panel').children[0]?.style['fill']).toBe('var(--_scene-node-muted)');
  expect(part('request').children[0]?.style['fill']).toBe('var(--_scene-mark)');
  expect(part('request').children[1]?.style['fill']).toBe('var(--_scene-on-ink)');
  expect(part('value').children[1]?.textContent).toBe('42');
  expect(part('value').getAttribute('transform')).toBe('translate(30 50)');
});

it('fits a body-font box note independently of a mono label', () => {
  const { stage, part } = paintPrimitives(
    (writer) => {
      writer.box({
        id: 'panel',
        x: 10,
        y: 10,
        width: 140,
        height: 45,
        label: 'Label',
        note: 'Detail',
        labelFamily: 'mono',
      });
    },
    {
      measureText: (text, size, _weight, family) => ({
        width: (text.length * size) / 2,
        lineHeight: size * (family === 'mono' ? 1 : 2),
      }),
    },
  );
  stage.render(0);
  const rows = part('panel').children.filter((row) => row.localName === 'text');
  expect(rows.map((row) => row.textContent)).toEqual(['Label', 'Detail']);
  expect(rows[1]?.style['fontFamily']).toBeUndefined();
});

it('uses the same whitespace policy for an inline fragment’s measurement and paint', () => {
  const measureText = vi.fn(
    (
      text: string,
      size: number,
      _weight: number,
      _family?: string,
      _parent?: SVGElement,
      preserveSpace?: boolean,
    ) => ({
      width: (preserveSpace ? text.length : text.trim().length) * size,
      lineHeight: size,
    }),
  );
  const { stage, part } = paintPrimitives(
    (writer) => {
      expect(writer.direction).toBe('rtl');
      const style = { family: 'display', size: 10, width: 100, preserveSpace: true } as const;
      expect(writer.textWidth(' a  ', style)).toBe(40);
      writer.text({ ...style, id: 'fragment', x: 60, y: 80, text: ' a  ' });
    },
    { direction: 'rtl', measureText },
  );
  stage.render(0);
  expect(part('fragment').children[0]?.style['whiteSpace']).toBe('pre');
  expect(part('fragment').children[0]?.textContent).toBe(' a  ');
  expect(measureText).toHaveBeenCalledWith(' a  ', 10, 600, 'display', undefined, true);
});
