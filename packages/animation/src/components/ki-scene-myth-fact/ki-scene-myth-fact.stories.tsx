import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-myth-fact.js';
import input from '../../../browser-tests/fixtures/references/myth-fact/two-lines/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-myth-fact', component: 'ki-scene-myth-fact' };

export const Paused = {
  render: () => h('ki-scene-myth-fact', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-myth-fact', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
