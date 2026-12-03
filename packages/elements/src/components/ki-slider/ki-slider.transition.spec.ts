import { expect, it } from 'vitest';
import {
  beginSliderDrag,
  serializeSlider,
  sliderChanged,
  sliderDragCandidate,
  updateSliderThumb,
} from './ki-slider.transition.js';

const scale = { min: 0, max: 10, step: 1 };

it('picks the nearest thumb while preserving a direct hit offset', () => {
  const drag = beginSliderDrag([2, 8], 0.9, true, true, scale);
  expect(drag.thumb).toBe(1);
  expect(drag.offset).toBeCloseTo(0.1);
  expect(sliderDragCandidate(0.9, 0.1, scale)).toBe(8);
});

it('bounds interval updates and serializes the public value shape', () => {
  const update = updateSliderThumb([2, 8], 0, 10, true, scale);
  expect(update).toEqual([8, 8]);
  expect(sliderChanged([8, 8], update)).toBe(false);
  expect(serializeSlider(update, true)).toBe('8,8');
  expect(serializeSlider(update, false)).toBe(8);
});
