import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-distribution.js';
import example from '../../../tests/fixtures/quantities/distribution.json';

defineCustomElement();

const spec = JSON.stringify(example);
export default { title: 'Animation/ki-scene-distribution', component: 'ki-scene-distribution' };

export const Paused = {
  render: () => h('ki-scene-distribution', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-distribution', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
