import { h } from '@stencil/core';

import example from '../../../browser-tests/fixtures/references/ui-walkthrough/card/spec.json';
import { defineCustomElement } from '../../../dist/components/ki-scene-ui-walkthrough.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default {
  title: 'Animation/ki-scene-ui-walkthrough',
  component: 'ki-scene-ui-walkthrough',
};

export const Opening = {
  render: () => h('ki-scene-ui-walkthrough', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-ui-walkthrough', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
