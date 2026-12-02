import { h } from '@stencil/core';

import { defineCustomElement } from '../../../dist/components/ki-scene-custom.js';
import { defineScene } from '../../../dist/index.js';
import { checkout, checkoutSpec } from './gallery.js';

defineCustomElement();

export default {
  title: 'Animation/ki-scene-custom',
  component: 'ki-scene-custom',
};

let registered = false;

export const Checkout = {
  render: () => {
    if (!registered) {
      const { ok, errors } = defineScene(checkout);
      if (!ok) throw new Error(errors.join('\n'));
      registered = true;
    }
    return h('ki-scene-custom', {
      type: checkout.id,
      spec: JSON.stringify(checkoutSpec()),
      autoplay: false,
    });
  },
};
