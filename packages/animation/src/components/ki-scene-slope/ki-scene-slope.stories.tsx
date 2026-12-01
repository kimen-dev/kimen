import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-slope.js';
import example from '../../../browser-tests/fixtures/references/slope/six-rows/spec.json';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-slope', component: 'ki-scene-slope' };

export const Paused = {
  render: () => h('ki-scene-slope', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-slope', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
