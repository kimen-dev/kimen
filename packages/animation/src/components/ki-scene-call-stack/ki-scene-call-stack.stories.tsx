import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-call-stack.js';
import { example } from './gallery.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-call-stack', component: 'ki-scene-call-stack' };

export const Paused = {
  render: () => h('ki-scene-call-stack', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-call-stack', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
