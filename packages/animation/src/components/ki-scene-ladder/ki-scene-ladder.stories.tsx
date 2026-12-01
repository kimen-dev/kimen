import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-ladder.js';
import input from '../../../browser-tests/fixtures/references/ladder/three-rungs/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-ladder', component: 'ki-scene-ladder' };

export const Paused = {
  render: () => h('ki-scene-ladder', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-ladder', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
