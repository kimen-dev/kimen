import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-checklist.js';
import input from '../../../browser-tests/fixtures/references/checklist/four-items/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-checklist', component: 'ki-scene-checklist' };

export const Paused = {
  render: () => h('ki-scene-checklist', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-checklist', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
