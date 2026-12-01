import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-causal-chain.js';
import input from '../../../browser-tests/fixtures/references/causal-chain/four-causes/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-causal-chain',
  component: 'ki-scene-causal-chain',
};

export const Paused = {
  render: () => h('ki-scene-causal-chain', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-causal-chain', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
