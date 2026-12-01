import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-venn.js';
import example from '../../../browser-tests/fixtures/references/venn/two-sets/spec.json';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-venn', component: 'ki-scene-venn' };

export const Paused = {
  render: () => h('ki-scene-venn', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-venn', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
