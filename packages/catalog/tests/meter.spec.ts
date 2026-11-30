// @spec:244-ki-meter
import { expect, it } from 'vitest';
import { renderUiSpec, validateUiSpec } from '../src/index.js';

it('S7 renders closed meter inputs and refuses unsupported variants and threshold tones', () => {
  const props = {
    label: 'API quota',
    value: 92,
    variant: 'bullet',
    thresholds: [{ at: 90, tone: 'warning', status: 'Near limit' }],
  };
  const meter = (overrides = {}) => ({
    version: 1,
    root: { component: 'ki-meter', props: { ...props, ...overrides } },
  });
  const surface = document.createElement('div');
  expect(renderUiSpec(meter(), { surface }).ok).toBe(true);
  expect(surface.firstElementChild?.localName).toBe('ki-meter');
  expect(Reflect.get(surface.firstElementChild ?? {}, 'thresholds')).toEqual(props.thresholds);
  expect(validateUiSpec(meter({ variant: 'circular' })).ok).toBe(false);
  expect(validateUiSpec(meter({ thresholds: [{ ...props.thresholds[0], tone: 'info' }] })).ok).toBe(
    false,
  );
  expect(validateUiSpec(meter({ thresholds: [{ ...props.thresholds[0], status: ' ' }] })).ok).toBe(
    false,
  );
  expect(validateUiSpec(meter({ value: undefined })).ok).toBe(false);
});
