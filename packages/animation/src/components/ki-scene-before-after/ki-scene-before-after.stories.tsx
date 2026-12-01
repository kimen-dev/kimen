import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-before-after.js';
import example from '../../../browser-tests/fixtures/references/before-after/two-states/spec.json';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-before-after', component: 'ki-scene-before-after' };

export const Paused = {
  render: () => h('ki-scene-before-after', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-before-after', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
