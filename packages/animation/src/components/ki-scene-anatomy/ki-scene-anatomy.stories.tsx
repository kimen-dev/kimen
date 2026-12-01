import { h } from '@stencil/core';

import input from '../../../browser-tests/fixtures/references/anatomy/http-request/spec.json';
import { defineCustomElement } from '../../../dist/components/ki-scene-anatomy.js';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-anatomy',
  component: 'ki-scene-anatomy',
};

export const Opening = {
  render: () => h('ki-scene-anatomy', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-anatomy', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
