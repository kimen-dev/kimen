import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-what-if.js';
import example from '../../../browser-tests/fixtures/references/what-if/card/spec.json';

defineCustomElement();
const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-what-if', component: 'ki-scene-what-if' };

export const Paused = {
  render: () => h('ki-scene-what-if', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-what-if', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
