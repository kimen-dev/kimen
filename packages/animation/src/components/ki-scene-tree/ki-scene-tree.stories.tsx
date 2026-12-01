import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-tree.js';
import example from '../../../browser-tests/fixtures/references/tree/card/spec.json';

defineCustomElement();
const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-tree', component: 'ki-scene-tree' };

export const Paused = {
  render: () => h('ki-scene-tree', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-tree', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
