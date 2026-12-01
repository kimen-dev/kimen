import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-big-number.js';
import example from '../../../tests/fixtures/quantities/big-number.json';

defineCustomElement();

const spec = JSON.stringify(example);
export default { title: 'Animation/ki-scene-big-number', component: 'ki-scene-big-number' };

export const Paused = {
  render: () => h('ki-scene-big-number', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-big-number', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
