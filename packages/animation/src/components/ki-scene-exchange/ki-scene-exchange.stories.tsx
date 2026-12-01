import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-exchange.js';
import input from '../../../browser-tests/fixtures/references/exchange/three-messages/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-exchange',
  component: 'ki-scene-exchange',
};

export const Paused = {
  render: () => h('ki-scene-exchange', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-exchange', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
