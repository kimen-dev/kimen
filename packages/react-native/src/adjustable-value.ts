import { Platform } from 'react-native';

interface AdjustableValue {
  readonly min: number;
  readonly max: number;
  readonly now: number;
  readonly text: string;
}

interface Steps {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export function adjustableValue(
  value: AdjustableValue,
  { min, max, step }: Steps,
): AdjustableValue {
  if (
    Platform.OS !== 'android' ||
    [min, max, step, value.min, value.max, value.now].every(Number.isInteger)
  )
    return value;

  // Android stores the range as integers. Reserve an extra unit for a partial
  // final step, which the slider can still reach with an accessibility action.
  const length = (max - min) / step;
  const last = Math.ceil(length - Number.EPSILON * Math.max(1, length));
  const unit = (position: number) =>
    position === max ? last : Math.round((position - min) / step);
  return { min: unit(value.min), max: unit(value.max), now: unit(value.now), text: value.text };
}
