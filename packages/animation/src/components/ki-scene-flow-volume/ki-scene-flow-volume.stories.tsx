import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-flow-volume.js';
import example from '../../../browser-tests/fixtures/references/flow-volume/card/spec.json';

defineCustomElement();
const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-flow-volume', component: 'ki-scene-flow-volume' };

export const Paused = {
  render: () => h('ki-scene-flow-volume', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-flow-volume', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
