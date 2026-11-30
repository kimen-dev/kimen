import { describe, expect, it } from 'vitest';
import { dialectOf } from '../src/dialect.js';
import { translateSurface } from '../src/translate.js';
import type { A2uiComponent } from '../src/protocol.js';

const chart = {
  heading: 'Daily runs',
  description: 'Thursday led.',
  type: 'bar',
  data: { rows: [{ day: 'Thu', runs: 2104 }] },
  x: { field: 'day', type: 'ordinal' },
  y: { field: 'runs', type: 'quantitative' },
};
const sparkline = { heading: 'Daily runs', description: 'Runs rose.', values: [8, 12, 21] };

describe('Kimen chart extensions', () => {
  const translate = (component: string, props: unknown) =>
    translateSurface({
      components: new Map<string, A2uiComponent>([['root', { id: 'root', component, props }]]),
      dialect: dialectOf('0.9.1'),
      surfaceId: 'charts',
      dataModel: {},
    });

  it('translates a literal chart and sparkline to the guarded catalog', () => {
    expect(translate('KimenChart', chart).spec?.root).toMatchObject({
      component: 'ki-chart',
      props: { data: JSON.stringify(chart.data) },
    });
    expect(translate('KimenSparkline', sparkline).spec?.root).toMatchObject({
      component: 'ki-sparkline',
      props: { values: '[8,12,21]' },
    });
  });

  it('rejects unknown channel types and named-source callbacks', () => {
    expect(translate('KimenChart', { ...chart, x: { field: 'day', type: 'script' } }).ok).toBe(
      false,
    );
    expect(translate('KimenChart', { ...chart, resolveSource: 'lookup' }).ok).toBe(false);
  });
});
