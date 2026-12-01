import { h } from '@stencil/core';

import example from '../../../browser-tests/fixtures/references/lower-third/card/spec.json';
import { defineCustomElement } from '../../../dist/components/ki-scene-lower-third.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default {
  title: 'Animation/ki-scene-lower-third',
  component: 'ki-scene-lower-third',
};

export const Opening = {
  render: () => h('ki-scene-lower-third', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-lower-third', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
