// @spec:275-animation-agent-tools
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import { expectAccessible } from '../../elements/browser-tests/axe.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import { defineCustomElement } from '../dist/components/ki-scene-custom.js';
import { defineScene } from '../dist/index.js';
import { checkout, checkoutSpec } from '../src/components/ki-scene-custom/gallery.js';
import { caption, changed } from './fixture.js';

function mount(type: string, parent: HTMLElement = document.body): HTMLElement {
  const sheet = document.createElement('style');
  sheet.textContent = base;
  document.body.append(sheet);
  const scene = document.createElement('ki-scene-custom');
  scene.setAttribute('type', type);
  scene.setAttribute('autoplay', 'false');
  scene.setAttribute('motion', 'reduced');
  scene.setAttribute('spec', JSON.stringify(checkoutSpec(type)));
  parent.append(scene);
  return scene;
}

beforeAll(() => {
  defineCustomElement();
  expect(defineScene(checkout)).toEqual({ ok: true, errors: [] });
});

afterEach(() => {
  document.body.replaceChildren();
});

it('S10 plays a registered scene with a named stage and keyboard-operable captions', async () => {
  // S10 mounts the player inside an application. The scene card defines the
  // named stage and controls, while the host page supplies the main landmark.
  const main = document.createElement('main');
  document.body.append(main);
  const scene = mount(checkout.id, main);
  await expect.element(page.getByRole('img', { name: 'Checkout flow' })).toBeVisible();
  expect(caption(scene)).toBe('Check the cart.');
  expect(scene.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(
    'Check the cart.',
  );
  const next = [...(scene.shadowRoot?.querySelectorAll('button') ?? [])].find(
    (button) => button.textContent === 'Next step',
  );
  expect(next).toBeDefined();
  next?.click();
  await changed(() => caption(scene) === 'Place the order.');
  await page.getByRole('button', { name: 'Previous step' }).click();
  await changed(() => caption(scene) === 'Check the cart.');
  next?.focus();
  await userEvent.keyboard(' ');
  await changed(() => caption(scene) === 'Place the order.');
  const cart = scene.shadowRoot?.querySelector('svg[part="stage"] [part="cart"]');
  const label = cart?.querySelector('text');
  const box = cart?.querySelector('rect');
  if (!label || !box) throw new Error('Missing the cart label or its painted box');
  // The scene card requires 4.5:1 for stage text. Axe can stop at the named
  // SVG image, so measure the label against the actual box fill as well.
  await expectAccessible(document.body, { svgTextOnRect: { label, box } });
});

it('S12 rejects an async builder without leaking its rejection or reserving its ID', async () => {
  const id = 'acme/async-checkout';
  const unhandled: unknown[] = [];
  const recordRejection = (event: PromiseRejectionEvent) => {
    event.preventDefault();
    unhandled.push(event.reason);
  };
  window.addEventListener('unhandledrejection', recordRejection);
  try {
    expect(
      defineScene({
        ...checkout,
        id,
        // eslint-disable-next-line @typescript-eslint/no-misused-promises -- Exercise an unsupported asynchronous builder.
        async build() {
          await Promise.resolve();
          throw new Error('Rejected after the trial');
        },
      }),
    ).toEqual({ ok: false, errors: ['Build failed: Scene builders must be synchronous.'] });
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(unhandled).toEqual([]);
    expect(document.body.querySelector('svg')).toBeNull();
    expect(defineScene({ ...checkout, id }).ok).toBe(true);
    mount(id);
    await expect.element(page.getByRole('img', { name: 'Checkout flow' })).toBeVisible();
  } finally {
    window.removeEventListener('unhandledrejection', recordRejection);
  }
});

it('S12 refuses a later frame failure and removes its trial SVG', async () => {
  const id = 'acme/broken';
  const result = defineScene({
    ...checkout,
    id,
    build(stage) {
      checkout.build(stage);
      stage.custom(
        'error',
        document.createElementNS('http://www.w3.org/2000/svg', 'g'),
        {},
        (write, state) => {
          write('data-frame', String(state.opacity));
          if (state.opacity === 0) throw new Error('Second cue failed');
        },
      );
      stage.fade(1.1, 'error', 0, { duration: 0 });
    },
  });
  expect(result).toEqual({ ok: false, errors: ['Build failed: Second cue failed'] });
  expect(document.body.querySelector('svg')).toBeNull();
  const scene = mount(id);
  await expect.element(page.getByRole('alert')).toBeVisible();
  expect(scene.shadowRoot?.querySelector('svg')).toBeNull();
  expect(defineScene({ ...checkout, id }).ok).toBe(true);
});

it('S13 preserves the original definition after a duplicate registration', async () => {
  const result = defineScene({ ...checkout, name: 'Should not replace checkout' });
  expect(result.errors.join()).toContain('already exists');
  mount(checkout.id);
  await expect.element(page.getByRole('img', { name: 'Checkout flow' })).toBeVisible();
});

it('S15 applies a surface token while the scene holds the end of its first cue', async () => {
  const scene = mount(checkout.id);
  const surface = 'rgb(25, 30, 35)';
  await expect.element(page.getByRole('img', { name: 'Checkout flow' })).toBeVisible();
  scene.style.setProperty('--ki-scene-surface', surface);
  const svg = scene.shadowRoot?.querySelector('svg');
  expect(svg && getComputedStyle(svg).backgroundColor).toBe(surface);
  expect(svg?.querySelector('[part="cart"]')?.getAttribute('style')).toContain('opacity: 1');
  expect(caption(scene)).toBe('Check the cart.');
});
