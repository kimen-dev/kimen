import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-process.js';
import captions from '../../../browser-tests/fixtures/references/process/four-items/spec.json';

defineCustomElement();

const spec = JSON.stringify(captions);

export default {
  title: 'Animation/ki-scene-process',
  component: 'ki-scene-process',
};

export const Paused = {
  render: () => h('ki-scene-process', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-process', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
