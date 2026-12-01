import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-term.js';
import input from '../../../browser-tests/fixtures/references/term/three-examples/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-term', component: 'ki-scene-term' };

export const Paused = {
  render: () => h('ki-scene-term', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-term', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
