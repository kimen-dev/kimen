import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-funnel.js';
import input from '../../../browser-tests/fixtures/references/funnel/four-stages/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-funnel',
  component: 'ki-scene-funnel',
};

export const Paused = {
  render: () => h('ki-scene-funnel', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-funnel', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
