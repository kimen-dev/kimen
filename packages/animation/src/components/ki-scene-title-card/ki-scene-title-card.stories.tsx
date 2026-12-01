import { h } from '@stencil/core';

import example from '../../../browser-tests/fixtures/references/title-card/card/spec.json';
import { defineCustomElement } from '../../../dist/components/ki-scene-title-card.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default {
  title: 'Animation/ki-scene-title-card',
  component: 'ki-scene-title-card',
};

export const Opening = {
  render: () => h('ki-scene-title-card', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-title-card', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
