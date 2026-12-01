import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-exponential.js';
import input from '../../../browser-tests/fixtures/references/exponential/six-days/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-exponential', component: 'ki-scene-exponential' };

export const Paused = {
  render: () => h('ki-scene-exponential', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-exponential', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
