import { expect, it, vi } from 'vitest';

const { register, defineElement } = vi.hoisted(() => ({
  register: vi.fn(() => ({ ok: true, errors: [] })),
  defineElement: vi.fn(),
}));
vi.mock('../dist/index.js', () => ({ defineScene: register }));
vi.mock('../dist/components/ki-scene-custom.js', () => ({ defineCustomElement: defineElement }));

it('registers the checkout fixture once and renders a paused player with its captions', async () => {
  const { Checkout } = await import('../src/components/ki-scene-custom/ki-scene-custom.stories.js');
  for (let count = 0; count < 2; count += 1) {
    const player = Checkout.render();
    expect(player).toMatchObject({
      $tag$: 'ki-scene-custom',
      $attrs$: {
        type: 'acme/checkout',
        autoplay: false,
      },
    });
    expect(JSON.stringify(player)).toContain('Place the order.');
  }
  expect(register).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ id: 'acme/checkout' }),
  );
  expect(defineElement).toHaveBeenCalled();
});
