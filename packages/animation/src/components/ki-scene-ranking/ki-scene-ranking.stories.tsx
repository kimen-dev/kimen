import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-ranking.js';
import example from '../../../browser-tests/fixtures/references/ranking/five-rows/playback.json';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-ranking', component: 'ki-scene-ranking' };

export const Paused = {
  render: () => h('ki-scene-ranking', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-ranking', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
