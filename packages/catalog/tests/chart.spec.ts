import { describe, expect, it } from 'vitest';
import { catalogData, renderUiSpec, validateUiSpec } from '../src/index.js';

const props = {
  type: 'bar',
  heading: 'Daily runs',
  description: 'Thursday led.',
  data: { rows: [{ day: 'Thu', runs: 2104 }] },
  x: { field: 'day', type: 'ordinal' },
  y: { field: 'runs', type: 'quantitative' },
};
const spec = (props: Record<string, unknown>, component = 'ki-chart') => ({
  version: 1,
  root: { component, props },
});

describe('chart catalog profiles', () => {
  it('validates named data and publishes the semantic channel profiles', () => {
    expect(validateUiSpec(spec({ ...props, data: { source: 'daily' } })).ok).toBe(true);
    expect(catalogData.components['ki-chart'].props.x.structured).toBe('chart-channel');
    expect(catalogData.components['ki-chart'].props.description.required).toBe(true);
  });

  it.each([
    { x: { field: 'day', type: 'symbolic' } },
    { y: { field: 'runs', type: 'quantitative', aggregate: 'eval' } },
    { y: { field: 'runs', type: 'quantitative', format: { style: 'unsafe' } } },
    { color: { field: 'day', expression: 'value' } },
    { data: { source: 'x', rows: [] } },
    { data: { rows: [{ day: { unexpected: 'object' } }] } },
    { resolveSource: 'daily' },
    { heading: '' },
  ])('rejects props outside the closed chart contract (%j)', (invalid) => {
    expect(validateUiSpec(spec({ ...props, ...invalid })).ok).toBe(false);
  });

  it('requires a subject and finding for authored sparklines', () => {
    expect(
      validateUiSpec(
        spec(
          { values: [1, 2, 4], heading: 'Daily runs', description: 'Runs rose.' },
          'ki-sparkline',
        ),
      ).ok,
    ).toBe(true);
    expect(
      validateUiSpec(spec({ values: [1, 2, 4], description: 'Runs rose.' }, 'ki-sparkline')).ok,
    ).toBe(false);
  });

  it('passes validated data to the component property without mutating the input', () => {
    const surface = document.createElement('div');
    expect(renderUiSpec(spec(props), { surface }).ok).toBe(true);
    expect(Reflect.get(surface.firstElementChild ?? {}, 'data')).toEqual(props.data);
    expect(props.x).toEqual({ field: 'day', type: 'ordinal' });
  });
});
