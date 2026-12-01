import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-aggregate.js';
import example from '../../../tests/fixtures/quantities/aggregate.json';

defineCustomElement();

const spec = JSON.stringify(example);
export default { title: 'Animation/ki-scene-aggregate', component: 'ki-scene-aggregate' };

export const Paused = {
  render: () => h('ki-scene-aggregate', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-aggregate', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
