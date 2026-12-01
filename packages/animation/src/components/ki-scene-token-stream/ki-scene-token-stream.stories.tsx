import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-token-stream.js';
import { example } from './gallery.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-token-stream', component: 'ki-scene-token-stream' };

export const Paused = {
  render: () => h('ki-scene-token-stream', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-token-stream', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
