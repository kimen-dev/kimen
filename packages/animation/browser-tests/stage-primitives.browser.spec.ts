// @spec:264-kimen-animation-foundation
import { expect, it } from 'vitest';

import { Stage, type StageDefinition } from '../src/engine/stage.js';
import sceneCss from '../src/player/scene.css?raw';

it('uses the local scene surface for ink painted on a solid part', () => {
  const view = document.createElement('div');
  const shadow = view.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = sceneCss;
  shadow.append(style);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('stage');
  shadow.append(svg);
  document.body.append(view);
  try {
    const part = document.createElementNS(svg.namespaceURI, 'g');
    part.setAttribute('part', 'chip');
    part.setAttribute(
      'style',
      '--ki-scene-surface: rgb(18, 30, 48); --ki-scene-on-ink: currentColor',
    );
    const ink = document.createElementNS(svg.namespaceURI, 'text');
    ink.setAttribute('style', 'fill: var(--_scene-on-ink)');
    part.append(ink);
    svg.append(part);
    expect(getComputedStyle(ink).fill).toBe('rgb(18, 30, 48)');
  } finally {
    view.remove();
  }
});

it('paints repeatable word reveals, focus, clipping and dependent travel', () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  document.body.append(svg);
  try {
    const definition: StageDefinition<null> = {
      schedule: () => ({
        duration: 4,
        steps: [
          [0, 'First'],
          [2, 'Second'],
        ],
      }),
      build(stage) {
        stage.rect({ id: 'target', x: 90, y: 80, width: 110, height: 50 });
        stage.text({
          id: 'phrase',
          x: 240,
          y: 140,
          words: true,
          text: 'Learn the words',
          size: 16,
          width: 320,
          hidden: true,
        });
        stage.token({ id: 'marker' });
        stage.path({ id: 'route', d: 'M90 100H290' });
        stage.place(0, 'marker', 90, 100);
        stage.travel(1, 'marker', 'route', { duration: 1 });
        stage.follow(1, 'marker', { duration: 1 });
        stage.write(1, 'phrase', { duration: 2 });
        stage.reveal(1, 'target', { duration: 1 });
        stage.focus(1, 'marker', { duration: 1 });
      },
    };
    const stage = new Stage(svg, definition, null, {
      locale: 'en',
      fontScale: 1,
      radiusScale: 1,
      rise: 0,
      ease: (progress) => progress,
      measureText: (text) => ({ width: text.length * 8, lineHeight: 18 }),
      dim: 0.72,
      minimumOpacity: 0.8,
    });
    stage.render(2);
    const frame = svg.innerHTML;
    expect(svg.querySelector('[part="marker"]')?.getAttribute('transform')).toBe(
      'translate(290 100)',
    );
    expect(svg.querySelector('[part="phrase"] tspan')?.getAttribute('opacity')).toBe('1');
    expect(getComputedStyle(svg.querySelector('[part="target"]') ?? svg).opacity).toBe('0.8');
    stage.render(3.5);
    stage.render(2);
    expect(svg.innerHTML).toBe(frame);
    expect(svg.getAnimations({ subtree: true })).toEqual([]);
  } finally {
    svg.remove();
  }
});

it('restores absent rectangle geometry when a morph is rewound', () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const stage = new Stage(
    svg,
    {
      schedule: () => ({ duration: 4, steps: [[0, 'Morph']] }),
      build(writer) {
        writer.rect({ id: 'target', x: 90, y: 80, width: 110, height: 50, radius: 8 });
        writer.morph(1, 'target', { width: 90, ry: 12 }, { duration: 1 });
        expect(() => writer.morph(1, 'target', { tabindex: 0 })).toThrow(RangeError);
        expect(() => writer.morph(1, 'target', { width: -1 })).toThrow(RangeError);
      },
    },
    null,
    {
      locale: 'en',
      fontScale: 1,
      radiusScale: 1,
      rise: 0,
      ease: (progress) => progress,
      measureText: (text) => ({ width: text.length * 8, lineHeight: 18 }),
    },
  );
  const rect = svg.querySelector('rect');
  stage.render(0);
  expect(rect?.getAttribute('ry')).toBeNull();
  const first = svg.innerHTML;
  stage.render(2);
  expect(rect?.getAttribute('ry')).toBe('12');
  expect(rect?.getAttribute('width')).toBe('90');
  stage.render(0);
  expect(rect?.getAttribute('ry')).toBeNull();
  expect(svg.innerHTML).toBe(first);
});

it('S18 S19 samples reverse travel, fade and one measured word', () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.style.setProperty('--_scene-ink', 'rgb(15, 20, 25)');
  svg.style.setProperty('--_scene-accent-text', 'rgb(95, 10, 40)');
  document.body.append(svg);
  try {
    const stage = new Stage(
      svg,
      {
        schedule: () => ({ duration: 4, steps: [[0, 'Highlight']] }),
        build(writer) {
          writer.path({ id: 'route', d: 'M90 100H290' });
          writer.token({ id: 'marker' });
          writer.travel(1, 'marker', 'route', { duration: 2, reverse: true, fade: true });
          writer.text({
            id: 'phrase',
            x: 130,
            y: 80,
            width: 220,
            size: 16,
            text: 'Una, palabra clave',
            words: true,
          });
          writer.highlightWord(1, 'phrase', 1, { duration: 1 });
          writer.underlineWord(1, 'phrase', 1, 'underline', { duration: 1 });
          writer.circumscribeWord(1, 'phrase', 1, 'outline', { duration: 1 });
        },
      },
      null,
      {
        locale: 'es',
        fontScale: 1,
        radiusScale: 1,
        rise: 0,
        ease: (progress) => progress,
        measureText: (text) => ({ width: text.length * 8, lineHeight: 18 }),
      },
    );
    const target = () => svg.querySelector<SVGGElement>('[part="marker"]');
    const words = [...svg.querySelectorAll('tspan')];
    const word = words[1];
    if (!word) throw new Error('Second word is missing');
    const bounds = word.getBBox();
    expect(stage.wordBounds('phrase', 1)).toMatchObject({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
    });
    expect(word.textContent).toBe('palabra');
    expect(stage.wordBounds('phrase', 3)).toBeUndefined();
    stage.render(1);
    expect(target()?.getAttribute('transform')).toBe('translate(290 100)');
    const first = svg.innerHTML;
    stage.render(2);
    expect(target()?.getAttribute('transform')).toBe('translate(190 100)');
    expect(words.map((span) => getComputedStyle(span).fill)).toEqual([
      'rgb(15, 20, 25)',
      'rgb(95, 10, 40)',
      'rgb(15, 20, 25)',
    ]);
    const underline = svg.querySelector<SVGPathElement>('[part="underline"]');
    const outline = svg.querySelector<SVGPathElement>('[part="outline"]');
    expect(underline?.getBBox().x).toBeCloseTo(bounds.x);
    expect(underline?.getBBox().width).toBeCloseTo(bounds.width);
    expect(underline?.getBBox().y).toBeGreaterThanOrEqual(bounds.y + bounds.height);
    expect(outline?.getBBox().x).toBeCloseTo(bounds.x - 4);
    expect(outline?.getBBox().width).toBeCloseTo(bounds.width + 8);
    expect(Number.parseFloat(underline?.style.strokeDashoffset ?? '')).toBe(0);
    expect(Number.parseFloat(outline?.style.strokeDashoffset ?? '')).toBe(0);
    stage.render(2.88);
    expect(target()?.getAttribute('transform')).toBe('translate(102 100)');
    expect(Number(target()?.style.opacity)).toBeCloseTo(0.5);
    stage.render(3);
    expect(target()?.style.opacity).toBe('0');
    stage.render(1);
    expect(svg.innerHTML).toBe(first);
  } finally {
    svg.remove();
  }
});

it('fits anchored values and draws a dashed lifeline from a hidden start', () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  document.body.append(svg);
  try {
    const stage = new Stage(
      svg,
      {
        schedule: () => ({ duration: 2, steps: [[0, 'Hold']] }),
        build(writer) {
          writer.text({
            id: 'label',
            x: 30,
            y: 30,
            size: 16,
            width: 100,
            text: 'Start',
            anchor: 'start',
          });
          writer.num({
            id: 'value',
            x: 220,
            y: 30,
            size: 16,
            width: 40,
            value: 10000,
            template: 'Count {n}',
            anchor: 'end',
          });
          writer.line({ id: 'lifeline', d: 'M100 40V140', dashed: true, hidden: true });
          writer.draw(0.5, 'lifeline', { duration: 1 });
          writer.count(0.5, 'value', 1234567, { duration: 1 });
        },
      },
      null,
      {
        locale: 'en',
        fontScale: 1,
        radiusScale: 1,
        rise: 0,
        ease: (progress) => progress,
        measureText: (text) => ({ width: text.length * 8, lineHeight: 18 }),
      },
    );
    const label = svg.querySelector('[part="label"] text');
    const value = svg.querySelector<SVGTextElement>('[part="value"]');
    const line = svg.querySelector<SVGPathElement>('[part="lifeline"]');
    stage.render(0);
    expect(line?.style.strokeOpacity).toBe('0');
    stage.render(2);
    expect(label?.getAttribute('text-anchor')).toBe('start');
    expect(value?.getAttribute('text-anchor')).toBe('end');
    expect(value?.textContent).toBe('Count 1,234,567');
    expect(value?.getBBox().width).toBeLessThanOrEqual(40.01);
    // The Exchange card uses five stage units on and five off. CSSOM can add px.
    expect(getComputedStyle(line ?? svg).strokeDasharray).toMatch(/^5(?:px)?,?\s+5(?:px)?$/u);
    expect(line?.hasAttribute('pathLength')).toBe(false);
    expect(line?.style.strokeOpacity).toBe('1');
    stage.render(0);
    expect(line?.style.strokeOpacity).toBe('0');
  } finally {
    svg.remove();
  }
});

it.each(['ltr', 'rtl'] as const)(
  'S25 reveals and covers text from the %s line start',
  (direction) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    document.body.append(svg);
    try {
      const stage = new Stage(
        svg,
        {
          schedule: () => ({ duration: 4, steps: [[0, 'Reveal']] }),
          build(writer) {
            writer.text({ id: 'phrase', x: 320, y: 120, text: 'مرحبا بكم', width: 240, size: 20 });
            writer.reveal(0, 'phrase', { duration: 2 });
            writer.unreveal(2, 'phrase', { duration: 2 });
          },
        },
        null,
        {
          direction,
          locale: 'ar',
          fontScale: 1,
          radiusScale: 1,
          rise: 0,
          ease: (progress) => progress,
          measureText: (text) => ({ width: text.length * 12, lineHeight: 24 }),
        },
      );
      const clip = svg.querySelector<SVGRectElement>('clipPath rect');
      if (!clip) throw new Error('Missing reveal clip');
      const start = () =>
        clip.x.baseVal.value * (clip.transform.baseVal.consolidate()?.matrix.a ?? 1);
      stage.render(2);
      const edge = start();
      const width = clip.width.baseVal.value;
      for (const time of [1, 3]) {
        stage.render(time);
        expect(start()).toBeCloseTo(edge);
        expect(clip.width.baseVal.value).toBeCloseTo(width / 2);
      }
    } finally {
      svg.remove();
    }
  },
);
