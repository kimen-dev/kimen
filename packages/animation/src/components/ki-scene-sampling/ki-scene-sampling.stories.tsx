import { h } from '@stencil/core';

import example from '../../../browser-tests/fixtures/references/sampling/card/spec.json';
import { defineCustomElement } from '../../../dist/components/ki-scene-sampling.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default {
  title: 'Animation/ki-scene-sampling',
  component: 'ki-scene-sampling',
};

export const Opening = {
  render: () => h('ki-scene-sampling', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-sampling', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
