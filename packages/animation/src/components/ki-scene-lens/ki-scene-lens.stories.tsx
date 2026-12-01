import { h } from '@stencil/core';

import input from '../../../browser-tests/fixtures/references/lens/request-field/spec.json';
import { defineCustomElement } from '../../../dist/components/ki-scene-lens.js';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-lens',
  component: 'ki-scene-lens',
};

export const Opening = {
  render: () => h('ki-scene-lens', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-lens', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
