import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-agent-loop.js';
import { example } from './gallery.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-agent-loop', component: 'ki-scene-agent-loop' };

export const Paused = {
  render: () => h('ki-scene-agent-loop', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-agent-loop', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
