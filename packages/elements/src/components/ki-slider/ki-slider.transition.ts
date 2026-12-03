import { scaleFraction, snapValue } from './ki-slider.math.js';
import type { SliderScale, SliderSelection } from './ki-slider.math.js';

export type SliderThumb = 0 | 1;

export const serializeSlider = (selection: SliderSelection, range: boolean): number | string =>
  range ? `${String(selection[0])},${String(selection[1])}` : selection[0];

export function sliderChanged(before: SliderSelection, after: SliderSelection): boolean {
  return before[0] !== after[0] || before[1] !== after[1];
}

export function updateSliderThumb(
  [lower, upper]: SliderSelection,
  thumb: SliderThumb,
  candidate: number,
  range: boolean,
  scale: SliderScale,
): SliderSelection {
  const value = snapValue(candidate, scale);
  return [
    thumb === 0 ? (range ? Math.min(value, upper) : value) : lower,
    thumb === 1 ? Math.max(value, lower) : upper,
  ];
}

interface SliderDragState {
  thumb: SliderThumb;
  start: SliderSelection;
  offset: number;
  chooseDirection: boolean;
}

export function beginSliderDrag(
  start: SliderSelection,
  position: number,
  hitThumb: boolean,
  range: boolean,
  scale: SliderScale,
): SliderDragState {
  const lower = scaleFraction(start[0], scale);
  const upper = scaleFraction(start[1], scale);
  const thumb: SliderThumb =
    range && Math.abs(position - upper) < Math.abs(position - lower) ? 1 : 0;
  return {
    thumb,
    start,
    offset: hitThumb ? position - (thumb === 0 ? lower : upper) : 0,
    chooseDirection: range && start[0] === start[1],
  };
}

export function sliderDragCandidate(
  position: number,
  offset: number,
  { min, max }: SliderScale,
): number {
  const fraction = Math.max(0, Math.min(1, position - offset));
  return fraction * max + (1 - fraction) * min;
}
