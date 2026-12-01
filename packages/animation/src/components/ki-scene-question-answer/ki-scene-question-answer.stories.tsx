import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-question-answer.js';
import input from '../../../browser-tests/fixtures/references/question-answer/two-lines/spec.json';

defineCustomElement();

const spec = JSON.stringify(input);

export default {
  title: 'Animation/ki-scene-question-answer',
  component: 'ki-scene-question-answer',
};

export const Paused = {
  render: () => h('ki-scene-question-answer', { spec, autoplay: false, motion: 'reduced' }),
};

export const MaterialThreeDark = {
  render: () =>
    h(
      'section',
      { 'data-ki-theme': 'material3', 'data-ki-color-scheme': 'dark' },
      h('ki-scene-question-answer', { spec, autoplay: false, motion: 'reduced' }),
    ),
};
