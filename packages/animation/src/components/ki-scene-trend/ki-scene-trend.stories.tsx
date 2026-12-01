import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-trend.js';
import input from '../../../browser-tests/fixtures/references/trend/launch/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-trend', component: 'ki-scene-trend' };

export const Paused = {
  render: () => h('ki-scene-trend', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-trend', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
