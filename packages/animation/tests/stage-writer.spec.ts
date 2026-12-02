import { afterEach, expect, it, vi } from 'vitest';

import { paintedStage } from './fixtures/painted-stage.js';
import { StageSvgNode, sampleStage } from './fixtures/stage-svg.js';

const schedule = () => ({ duration: 2, steps: [[0, 'Start']] as const });

afterEach(() => {
  vi.restoreAllMocks();
});

it('fits and paints anchored mono labels on token-backed boxes and callouts', () => {
  const measureText = vi.fn((text: string, size: number) => ({
    width: text.length * size * 0.6,
    lineHeight: size * 1.1,
  }));
  const { stage, svg } = paintedStage(
    {
      schedule: () => ({ duration: 6, steps: [[0, 'Inspect the panel.']] }),
      build(writer) {
        writer.box({
          id: 'panel',
          x: 20,
          y: 30,
          width: 120,
          height: 40,
          label: '<slot>',
          fill: 'surface',
          labelSize: 13,
          labelFamily: 'mono',
        });
        writer.callout({
          id: 'label',
          x: 20,
          y: 90,
          d: 'M80 80H30',
          text: 'Start here',
          width: 75,
          size: 12,
          family: 'mono',
          anchor: 'start',
          arrow: false,
        });
        writer.point(0, 'label');
      },
    },
    null,
    { measureText, direction: 'rtl' },
  );
  stage.render(1);
  expect(svg.find('panel')?.children[0]?.style['fill']).toBe('var(--_scene-surface)');
  expect(svg.find('panel')?.children[1]?.getAttribute('font-size')).toBe('13');
  expect(svg.find('label')?.children.at(-1)?.getAttribute('text-anchor')).toBe('end');
  expect(svg.find('label')?.children.at(-1)?.style['fontFamily']).toContain('--ki-scene-font-mono');
  expect(measureText).toHaveBeenCalledWith('<slot>', 13, 600, 'mono');
  expect(svg.find('label-line')?.localName).toBe('path');
});

it('builds a custom graphic with the stage document and paints it at seek time', () => {
  const { stage, svg } = paintedStage(
    {
      schedule: () => ({ duration: 6, steps: [[0, 'Inspect the mark.']] }),
      build(writer) {
        writer.custom(
          'mark',
          (document) => document.createElementNS('http://www.w3.org/2000/svg', 'circle'),
          { opacity: 0 },
          (write, frame) => {
            write('cx', String(frame.x));
          },
        );
        writer.appear(0, 'mark', { rise: 0 });
        writer.move(1, 'mark', { x: 30, y: 0, duration: 2 });
      },
    },
    null,
  );
  stage.render(2);
  expect(svg.find('mark')?.getAttribute('cx')).toBe('15');
  stage.render(0);
  expect(svg.find('mark')?.style['opacity']).toBe('0');
});

it('fits one scaled row into a positive height that is shorter than the requested line', () => {
  const { stage, svg } = paintedStage(
    {
      schedule: () => ({ duration: 6, steps: [[0, 'Inspect the row.']] }),
      build(writer) {
        writer.text({ id: 'row', x: 20, y: 30, width: 100, height: 13, size: 12, text: 'Code' });
      },
    },
    null,
    { fontScale: 1.15 },
  );
  stage.render(1);
  const row = svg.find('row')?.children.find(({ localName }) => localName === 'text');
  expect(row?.textContent).toBe('Code');
  expect(Number(row?.getAttribute('font-size')) * 1.1).toBeLessThanOrEqual(13);
});

it('highlights a path interval using eased position in either traversal direction', () => {
  const { stage, svg } = paintedStage(
    {
      schedule: () => ({ duration: 6, steps: [[0, 'Follow the marker.']] }),
      build(writer) {
        writer.box({ id: 'layer', x: 0, y: 20, width: 40, height: 30 });
        writer.path({ id: 'route', d: 'M20 0V100' });
        writer.token({ id: 'tk' });
        const highlight = [{ target: 'layer', from: 0.2, to: 0.5 }];
        writer.travel(0, 'tk', 'route', { duration: 2, highlight });
        writer.travel(3, 'tk', 'route', { duration: 2, reverse: true, highlight });
      },
    },
    null,
    { ease: (progress) => progress * progress },
  );
  const rect = svg.find('layer')?.children[0];
  stage.render(1);
  expect(svg.find('tk')?.getAttribute('transform')).toBe('translate(20 25)');
  expect(rect?.style['fill']).toBe('var(--_scene-accent-soft)');
  stage.render(2);
  expect(rect?.style['fill']).toBe('var(--_scene-node)');
  stage.render(4.6);
  expect(rect?.style['fill']).toBe('var(--_scene-accent-soft)');
  stage.render(5);
  expect(rect?.style['fill']).toBe('var(--_scene-node)');
});

it('fits and anchors display text with the requested font and ink', () => {
  const measureText = vi.fn((text: string, size: number) => ({
    width: text.length * size,
    lineHeight: size,
  }));
  const { svg, stage } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.text({
          id: 'heading',
          x: 20,
          y: 40,
          width: 75,
          height: 24,
          size: 20,
          text: 'Chapter',
          family: 'display',
          anchor: 'start',
          ink: 'accent-text',
        });
      },
    },
    null,
    { measureText, direction: 'rtl' },
  );
  stage.render(0);
  expect(measureText).toHaveBeenCalledWith('Chapter', 20, 600, 'display');
  const text = svg
    .part('heading')
    .descendants()
    .find((node) => node.localName === 'text');
  expect(text?.getAttribute('text-anchor')).toBe('end');
  expect(text?.getAttribute('x')).toBe('20');
  expect(text?.textContent).toBe('Ch…');
  expect(text?.style['fontFamily']).toContain('--ki-scene-font-display');
  expect(text?.style['fill']).toBe('var(--_scene-accent-text)');
});

it('paints custom graphics with their own document and the sampled authored time', () => {
  const { svg, stage } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.custom(
          'sample',
          (document) => document.createElementNS('http://www.w3.org/2000/svg', 'circle'),
          {},
          (write, _frame, seconds) => {
            write('cx', String(seconds));
          },
        );
      },
    },
    null,
  );
  stage.render(1.25);
  expect(svg.part('sample').getAttribute('cx')).toBe('1.25');
  stage.render(6);
  expect(svg.part('sample').getAttribute('cx')).toBe('2');
  stage.render(0.5);
  expect(svg.part('sample').getAttribute('cx')).toBe('0.5');
});

it('preserves a mark’s authored role and lets the active accent take it over', () => {
  const { svg, stage } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.rect({
          id: 'track',
          x: 4,
          y: 0,
          width: 50,
          height: 26,
          radius: 13,
          ink: 'connector',
        });
        stage.dot({ id: 'knob', x: 18, y: 13, ink: 'node' });
        stage.line({ id: 'rule', d: 'M0 0H10', ink: 'mark' });
        stage.highlight(1, 'track');
      },
    },
    null,
  );
  stage.render(0);
  expect(svg.part('track').style['fill']).toBe('var(--_scene-connector)');
  expect(svg.part('track').style['rx']).toContain('--ki-scene-radius-mark');
  expect(svg.part('knob').style['fill']).toBe('var(--_scene-node)');
  expect(svg.part('rule').style['stroke']).toBe('var(--_scene-mark)');
  stage.render(2);
  expect(svg.part('track').style['fill']).toBe('var(--_scene-accent)');
});

it('samples tokenized corners independently of forward and backward seeks', () => {
  const definition = {
    schedule,
    build(stage: ReturnType<typeof sampleStage>['stage']) {
      stage.rect({ id: 'box', x: 0, y: 0, width: 40, height: 20, radius: 8 });
      stage.morph(0, 'box', { rx: 0 }, { duration: 1 });
    },
  };
  const direct = sampleStage(definition, null);
  const sequential = sampleStage(definition, null);
  direct.stage.render(1);
  sequential.stage.render(0);
  expect(sequential.svg.part('box').style['rx']).toContain('* 2');
  sequential.stage.render(1);
  expect(sequential.svg.part('box').getAttribute('rx')).toBe('0');
  expect(sequential.svg.part('box').style['rx']).toBe(direct.svg.part('box').style['rx']);
  sequential.stage.render(0.5);
  expect(sequential.svg.part('box').style['rx']).toContain('* 1');
  sequential.stage.render(1);
  expect(sequential.svg.part('box').style['rx']).toBe(direct.svg.part('box').style['rx']);
});

it('reveals punctuation with adjacent words and keeps lexical emphasis separate', () => {
  const { svg, stage } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.text({
          id: 'line',
          x: 320,
          y: 100,
          width: 280,
          size: 20,
          text: '“How it works!”',
          words: true,
        });
        stage.write(0, 'line', { duration: 1.5 });
        stage.highlightWord(0, 'line', 0);
      },
    },
    null,
  );
  const line = svg
    .part('line')
    .descendants()
    .find((node) => node.localName === 'text');
  const paint = () =>
    line?.children.map((node) => [node.textContent, node.getAttribute('opacity')]);
  stage.render(0);
  expect(line?.textContent.trim()).toBe('');
  expect(paint()).toEqual([
    ['“', '0'],
    ['How', '0'],
    ['it', '0'],
    ['works', '0'],
    ['!”', '0'],
  ]);
  stage.render(0.5);
  expect(paint()).toEqual([
    ['“', '1'],
    ['How', '1'],
    ['it', '0'],
    ['works', '0'],
    ['!”', '0'],
  ]);
  expect(line?.children[0]?.getAttribute('fill')).toBeNull();
  expect(line?.children[1]?.getAttribute('fill')).toContain('accent-text');
  stage.render(1.5);
  expect(paint()?.at(-1)).toEqual(['!”', '1']);
});

it('reveals a wordless line one grapheme at a time', () => {
  const { svg, stage } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.text({
          id: 'emoji',
          x: 320,
          y: 100,
          width: 200,
          size: 20,
          text: '👩‍🚀✨',
          words: true,
        });
        stage.write(0, 'emoji', { duration: 1 });
      },
    },
    null,
  );
  const line = svg
    .part('emoji')
    .descendants()
    .find((node) => node.localName === 'text');
  stage.render(0.5);
  expect(line?.textContent).toBe('');
  expect(line?.children.map((node) => [node.textContent, node.getAttribute('opacity')])).toEqual([
    ['👩‍🚀', '1'],
    ['✨', '0'],
  ]);
  expect(stage.wordBounds('emoji', 0)).toBeUndefined();
  stage.render(1);
  expect(line?.children.at(-1)?.getAttribute('opacity')).toBe('1');
});

it('keeps one measurable span per lexical word in a phrase without a write cue', () => {
  const { svg, stage } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.text({
          id: 'phrase',
          x: 130,
          y: 80,
          width: 220,
          size: 16,
          text: 'Una, palabra clave',
          words: true,
        });
        stage.highlightWord(1, 'phrase', 1);
        stage.underlineWord(1, 'phrase', 1, 'underline');
        stage.circumscribeWord(1, 'phrase', 1, 'outline');
      },
    },
    null,
    { locale: 'es' },
  );
  const line = svg.part('phrase').children.find((node) => node.localName === 'text');
  stage.render(2);
  expect(line?.children.map((node) => node.textContent)).toEqual(['Una', 'palabra', 'clave']);
  expect(line?.textContent).toBe(',  ');
  expect(line?.children.map((node) => node.getAttribute('fill'))).toEqual([
    null,
    'var(--_scene-accent-text)',
    null,
  ]);
  expect(stage.wordBounds('phrase', 1)).toEqual(line?.children[1]?.getBBox());
});

it.each([
  { label: '02', x: 64, width: 194, size: 150, anchor: 'start', direction: 'ltr' },
  { label: 'Home', x: 82, width: 108, size: 14, anchor: 'start', direction: 'ltr' },
  { label: 'Infected at once', x: 420, width: 190, size: 13, anchor: 'start', direction: 'ltr' },
  { label: 'Sample name', x: 626, width: 92, size: 12, anchor: 'end', direction: 'ltr' },
  { label: 'مرحبا', x: 626, width: 92, size: 12, anchor: 'end', direction: 'rtl' },
  { label: 'WWWWWWW', x: 626, width: 92, size: 26, anchor: 'end', direction: 'ltr', shrink: true },
] as const)('fits the painted $label bounds with $direction direction', (example) => {
  const { label, x, width, size, anchor, direction } = example;
  const leftPadding = 3.0918;
  const rightPadding = 3;
  const measureText = (text: string, fontSize: number) => ({
    width: text.length * fontSize * 0.5,
    lineHeight: fontSize * 1.1,
  });
  vi.spyOn(StageSvgNode.prototype, 'getComputedTextLength').mockImplementation(function (
    this: StageSvgNode,
  ) {
    return measureText(this.textContent, Number(this.getAttribute('font-size'))).width;
  });
  vi.spyOn(StageSvgNode.prototype, 'getBBox').mockImplementation(function (this: StageSvgNode) {
    const baseline = Number(this.getAttribute('y'));
    const origin = Number(this.getAttribute('x')) + Number(this.getAttribute('dx'));
    const advance = this.getComputedTextLength();
    const end = this.getAttribute('text-anchor') === 'end';
    return {
      x: origin - (end === (direction === 'ltr') ? advance : 0) - leftPadding,
      y: baseline - 10,
      width: advance + leftPadding + rightPadding,
      height: 12,
    };
  });
  const { svg } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.text({ id: 'label', text: label, x, y: 80, width, size, anchor });
      },
    },
    null,
    { direction, measureText },
    new StageSvgNode('svg', true),
  );
  const row = svg.part('label').children.find((node) => node.localName === 'text');
  if (!row) throw new Error('Expected a rendered label');
  const box = row.getBBox();
  if (anchor === 'start') {
    expect(box.x).toBeCloseTo(x, 3);
    expect(box.x + box.width).toBeLessThanOrEqual(x + width);
  } else {
    expect(box.x).toBeGreaterThanOrEqual(x - width);
    expect(box.x + box.width).toBeCloseTo(x, 3);
  }
  expect(row.getAttribute('x')).toBe(String(x));
  expect(row.getAttribute('y')).toBe('80');
  const fittedSize = Number(row.getAttribute('font-size'));
  if ('shrink' in example) {
    expect(fittedSize).toBeGreaterThan(size * 0.9);
    expect(fittedSize).toBeLessThan(size);
  } else {
    expect(fittedSize).toBe(size);
  }
  expect(row.textContent).toBe(label);
});

it('hides a closed reveal from assistive technology and restores it as soon as it paints', () => {
  const { stage, svg } = sampleStage(
    {
      schedule,
      build(writer) {
        writer.text({ id: 'label', text: 'Role', x: 40, y: 30, width: 70, size: 15 });
        writer.reveal(0.5, 'label', { duration: 0.5 });
        writer.unreveal(1.5, 'label', { duration: 0.5 });
      },
    },
    null,
  );
  const label = svg.part('label');
  for (const [time, hidden] of [
    [0, 'true'],
    [0.75, null],
    [1, null],
    [2, 'true'],
  ] as const) {
    stage.render(time);
    expect(label.getAttribute('aria-hidden')).toBe(hidden);
  }
});

it.each(['ltr', 'rtl'] as const)(
  'keeps spaced fragments on the measured %s advance when the glyphs have side bearings',
  (direction) => {
    const measureText = (text: string, size: number) => ({
      width: text.length * size * 0.5,
      lineHeight: size,
    });
    vi.spyOn(StageSvgNode.prototype, 'getComputedTextLength').mockImplementation(function (
      this: StageSvgNode,
    ) {
      return measureText(this.textContent, Number(this.getAttribute('font-size'))).width;
    });
    vi.spyOn(StageSvgNode.prototype, 'getBBox').mockImplementation(function (this: StageSvgNode) {
      const advance = this.getComputedTextLength();
      const x = Number(this.getAttribute('x')) + Number(this.getAttribute('dx'));
      return {
        x: x - (direction === 'rtl' ? advance : 0) - 2,
        y: Number(this.getAttribute('y')) - 10,
        width: advance + 4,
        height: 12,
      };
    });
    const text = ' two  ';
    const style = {
      preserveSpace: true,
      width: 60.01,
      size: 20,
      anchor: direction === 'rtl' ? 'end' : 'start',
    } as const;
    const { svg } = sampleStage(
      {
        schedule,
        build(writer) {
          const x = direction === 'rtl' ? 580 : 60;
          const advance = writer.textWidth(text, style);
          writer.text({ ...style, id: 'first', text, x, y: 80 });
          writer.text({
            ...style,
            id: 'second',
            text: 'next',
            x: x + (direction === 'rtl' ? -advance : advance),
            y: 80,
          });
        },
      },
      null,
      { direction, measureText },
      new StageSvgNode('svg', true),
    );
    const first = svg.part('first').children.find(({ localName }) => localName === 'text');
    const second = svg.part('second').children.find(({ localName }) => localName === 'text');
    if (!first || !second) throw new Error('Missing spaced fragments');
    expect(first.textContent).toBe(text);
    expect(first.getAttribute('dx')).toBeNull();
    expect(second.getAttribute('dx')).toBeNull();
    expect(first.getComputedTextLength()).toBe(60);
    expect(Number(second.getAttribute('x')) - Number(first.getAttribute('x'))).toBe(
      direction === 'rtl' ? -first.getComputedTextLength() : first.getComputedTextLength(),
    );
  },
);
