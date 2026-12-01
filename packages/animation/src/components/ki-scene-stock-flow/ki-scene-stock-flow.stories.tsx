import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-stock-flow.js';
import example from '../../../browser-tests/fixtures/references/stock-flow/card/spec.json';

defineCustomElement();
const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-stock-flow', component: 'ki-scene-stock-flow' };

export const Paused = {
  render: () => h('ki-scene-stock-flow', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-stock-flow', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
