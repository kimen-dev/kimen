import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-analogy.js';
import input from '../../../browser-tests/fixtures/references/analogy/three-pairs/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-analogy', component: 'ki-scene-analogy' };

export const Paused = {
  render: () => h('ki-scene-analogy', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-analogy', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
