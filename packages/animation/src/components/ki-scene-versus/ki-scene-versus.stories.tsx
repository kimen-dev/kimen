import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-versus.js';
import example from '../../../browser-tests/fixtures/references/versus/three-criteria/spec.json';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-versus', component: 'ki-scene-versus' };

export const Paused = {
  render: () => h('ki-scene-versus', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-versus', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
