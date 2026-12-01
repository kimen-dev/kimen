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
