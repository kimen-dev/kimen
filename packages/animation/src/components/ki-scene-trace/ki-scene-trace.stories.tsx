import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-trace.js';
import { example } from './gallery.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-trace', component: 'ki-scene-trace' };

export const Paused = {
  render: () => h('ki-scene-trace', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-trace', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
