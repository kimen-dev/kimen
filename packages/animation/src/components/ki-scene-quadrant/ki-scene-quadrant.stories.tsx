import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-quadrant.js';
import example from '../../../browser-tests/fixtures/references/quadrant/six-items/playback.json';

defineCustomElement();

const spec = JSON.stringify(example);

export default { title: 'Animation/ki-scene-quadrant', component: 'ki-scene-quadrant' };

export const Paused = {
  render: () => h('ki-scene-quadrant', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-quadrant', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
