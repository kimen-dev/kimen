import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-scale-ladder.js';
import example from '../../../tests/fixtures/quantities/scale-ladder.json';

defineCustomElement();

const spec = JSON.stringify(example);
export default { title: 'Animation/ki-scene-scale-ladder', component: 'ki-scene-scale-ladder' };

export const Paused = {
  render: () => h('ki-scene-scale-ladder', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-scale-ladder', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
