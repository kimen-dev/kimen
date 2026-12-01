import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-part-whole.js';
import input from '../../../browser-tests/fixtures/references/part-whole/four-parts/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-part-whole', component: 'ki-scene-part-whole' };

export const Paused = {
  render: () => h('ki-scene-part-whole', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-part-whole', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
