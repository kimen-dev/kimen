import { afterEach, expect, it, vi } from 'vitest';

import {
  clipCoverage,
  sceneEdges,
  sceneOpacity,
} from '../browser-tests/video-systems-observations.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('derives all four edges from an SVG bounding box with no DOMRect accessors', () => {
  expect(sceneEdges({ x: 44, y: 44, width: 332, height: 272 })).toEqual([44, 44, 376, 316]);
});

it('distinguishes a closed, complete and truncated Lower third clip', () => {
  const role = { x: 62, y: 294, width: 112, height: 18 };
  const mask = { x: 58, y: 290, width: 120, height: 26 };
  expect(clipCoverage({ ...mask, width: 0 }, role)).toBe('closed');
  expect(clipCoverage(mask, role)).toBe('open');
  expect(clipCoverage({ ...mask, width: 1 }, role)).toBe('partial');
  expect(clipCoverage({ ...mask, y: 300 }, role)).toBe('partial');
});

it('multiplies word opacity through its title group and stops at the stage', () => {
  const boundary = { opacity: '0.5', parentElement: null };
  const part = { opacity: '0', parentElement: boundary };
  const row = { opacity: '1', parentElement: part };
  const word = { opacity: '1', parentElement: row };
  vi.stubGlobal('getComputedStyle', (node: { opacity: string }) => ({ opacity: node.opacity }));
  const opacity = () => sceneOpacity(word as unknown as Element, boundary as unknown as Element);
  expect(opacity()).toBe(0);
  part.opacity = '0.4';
  word.opacity = '0.5';
  expect(opacity()).toBe(0.2);
  part.opacity = word.opacity = '1';
  expect(opacity()).toBe(1);
});
