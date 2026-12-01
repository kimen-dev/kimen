import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-cycle.js';
import input from '../../../browser-tests/fixtures/references/cycle/four-stages/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-cycle',
  component: 'ki-scene-cycle',
};

export const Paused = {
  render: () => h('ki-scene-cycle', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-cycle', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
