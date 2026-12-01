import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-code-morph.js';
import { example } from './gallery.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-code-morph', component: 'ki-scene-code-morph' };

export const Paused = {
  render: () => h('ki-scene-code-morph', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-code-morph', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
