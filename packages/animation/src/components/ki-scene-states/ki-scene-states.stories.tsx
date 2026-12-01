import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-states.js';
import input from '../../../browser-tests/fixtures/references/states/four-states/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-states', component: 'ki-scene-states' };

export const Paused = {
  render: () => h('ki-scene-states', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-states', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
