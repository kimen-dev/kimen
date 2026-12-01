import { h } from '@stencil/core';

import input from '../../../browser-tests/fixtures/references/stack/five-layers/spec.json';
import { defineCustomElement } from '../../../dist/components/ki-scene-stack.js';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-stack',
  component: 'ki-scene-stack',
};

export const Opening = {
  render: () => h('ki-scene-stack', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-stack', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
