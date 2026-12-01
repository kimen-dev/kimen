import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-key-phrase.js';
import input from '../../../browser-tests/fixtures/references/key-phrase/phrase/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default { title: 'Animation/ki-scene-key-phrase', component: 'ki-scene-key-phrase' };

export const Paused = {
  render: () => h('ki-scene-key-phrase', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-key-phrase', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
