import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-flow.js';
import input from '../../../browser-tests/fixtures/references/flow/two-yes-steps/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-flow',
  component: 'ki-scene-flow',
};

export const Paused = {
  render: () => h('ki-scene-flow', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-flow', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
