import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-explainer.js';
import { example } from './gallery.js';

defineCustomElement();
const spec = JSON.stringify(example);

export default { title: 'Animation/ki-explainer', component: 'ki-explainer' };

export const Paused = {
  render: () => h('ki-explainer', { spec, autoplay: false, motion: 'reduced' }),
};

export const Storyboard = {
  render: () => h('ki-explainer', { spec, motion: 'storyboard' }),
};
