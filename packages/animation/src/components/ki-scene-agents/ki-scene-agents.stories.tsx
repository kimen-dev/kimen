import { h } from '@stencil/core';

import example from '../../../browser-tests/fixtures/references/agents/card/spec.json';
import { defineCustomElement } from '../../../dist/components/ki-scene-agents.js';

defineCustomElement();

const spec = JSON.stringify(example);

export default {
  title: 'Animation/ki-scene-agents',
  component: 'ki-scene-agents',
};

export const Opening = {
  render: () => h('ki-scene-agents', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-agents', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
