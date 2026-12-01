import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-sorting.js';
import { example } from './gallery.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-sorting', component: 'ki-scene-sorting' };

export const Paused = {
  render: () => h('ki-scene-sorting', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-sorting', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
