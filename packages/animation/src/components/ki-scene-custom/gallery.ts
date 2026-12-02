import type { SceneSpec } from '../../contracts/scene-definition.js';
import type { BoxOptions } from '../../engine/stage.js';

interface CheckoutWriter {
  box(options: BoxOptions): void;
  appear(time: number, part: string): void;
  move(time: number, part: string, offset: { x: number; y: number }): void;
}

export const checkout = {
  id: 'acme/checkout',
  name: 'Checkout flow',
  duration: 2,
  steps: [
    [0, 'Check the cart.'],
    [1, 'Place the order.'],
  ] as const,
  build(stage: CheckoutWriter): void {
    stage.box({ id: 'cart', x: 100, y: 120, width: 140, height: 64, label: 'Cart', hidden: true });
    stage.appear(0.1, 'cart');
    stage.move(1.1, 'cart', { x: 200, y: 0 });
  },
};

export function checkoutSpec(type = checkout.id): SceneSpec<Record<string, never>> {
  return { type, data: {}, say: checkout.steps.map(([, say]) => say) };
}

export default {
  html: `<ki-scene-custom autoplay="false" motion="reduced"><script type="application/json">${JSON.stringify(checkoutSpec())}</script></ki-scene-custom>`,
  width: 640,
  async prepare(wrapper: HTMLElement): Promise<void> {
    const { defineScene } = await import('../../../dist/index.js');
    const result = defineScene(checkout);
    if (!result.ok && !result.errors.some((message) => message.includes('already exists'))) {
      throw new Error(result.errors.join('\n'));
    }
    const scene = wrapper.querySelector('ki-scene-custom');
    if (!scene) throw new Error('Missing custom scene gallery');
    scene.setAttribute('type', checkout.id);
    await scene.goToStep(0);
  },
};
