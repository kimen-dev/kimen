import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-relationship.js';
import example from '../../../tests/fixtures/quantities/relationship.json';

defineCustomElement();

const spec = JSON.stringify(example);
export default { title: 'Animation/ki-scene-relationship', component: 'ki-scene-relationship' };

export const Paused = {
  render: () => h('ki-scene-relationship', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-relationship', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
