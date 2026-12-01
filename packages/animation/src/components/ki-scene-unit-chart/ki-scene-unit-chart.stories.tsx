import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-unit-chart.js';
import example from '../../../tests/fixtures/quantities/unit-chart.json';

defineCustomElement();

const spec = JSON.stringify(example);
export default { title: 'Animation/ki-scene-unit-chart', component: 'ki-scene-unit-chart' };

export const Paused = {
  render: () => h('ki-scene-unit-chart', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-unit-chart', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
