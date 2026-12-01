import { h } from '@stencil/core';

import input from '../../../browser-tests/fixtures/references/cutaway/four-entries/spec.json';
import { defineCustomElement } from '../../../dist/components/ki-scene-cutaway.js';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-cutaway',
  component: 'ki-scene-cutaway',
};

export const Opening = {
  render: () => h('ki-scene-cutaway', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-cutaway', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
