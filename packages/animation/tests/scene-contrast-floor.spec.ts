import { expect, it, vi } from 'vitest';

import { sceneContrastLimit } from '../src/player/scene-contrast.js';

it('uses the live enhanced contrast floor for neutral glyphs over neutral surfaces', () => {
  const palette: Record<string, number[]> = {
    black: [0, 0, 0, 255],
    white: [255, 255, 255, 255],
  };
  const canvas = {
    fillStyle: '',
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    getImageData() {
      return { data: palette[this.fillStyle] };
    },
  };
  const svg = {
    ownerDocument: {
      createElement: () => ({ getContext: () => canvas }),
      defaultView: {
        getComputedStyle: () => ({ backgroundColor: 'white', fill: 'black' }),
      },
    },
  } as unknown as SVGSVGElement;
  const text = {
    localName: 'text',
    querySelector: () => null,
    querySelectorAll: () => [],
    style: { fill: 'var(--_scene-ink-muted)' },
  } as unknown as SVGElement;
  let more = false;
  const contrast = sceneContrastLimit(svg, () => more);
  const standard = contrast(text, 'text');
  more = true;
  expect(contrast(text, 'text')).toBeGreaterThan(standard + 0.1);
  text.style.fill = 'var(--_scene-accent-text)';
  expect(contrast(text, 'text')).toBe(standard);
  text.style.fill = 'var(--_scene-ink-muted)';
  more = false;
  expect(contrast(text, 'text')).toBe(standard);
});
