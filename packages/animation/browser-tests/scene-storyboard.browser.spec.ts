// @spec:274-animation-explainer
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import { changed, input, marker, mount } from './fixture.js';

beforeAll(defineCustomElement);
afterEach(() => {
  document.body.replaceChildren();
});

it('S5 renders the same held frame and narration as reduced playback without controls', async () => {
  const host = await mount();
  host.motion = 'reduced';
  await changed(() => marker(host) === 90);
  const playback = host.shadowRoot?.querySelector('[part="tk"]')?.getAttribute('transform');
  host.motion = 'storyboard';
  await expect.element(page.getByRole('img', { name: 'Step 1' })).toBeVisible();
  const frames = [...(host.shadowRoot?.querySelectorAll('figure') ?? [])];
  expect(frames).toHaveLength(5);
  expect(frames[0]?.querySelector('[part="tk"]')?.getAttribute('transform')).toBe(playback);
  expect(frames.map((frame) => frame.querySelector('figcaption')?.textContent)).toEqual(input.say);
  expect(host.shadowRoot?.querySelector('button, input')).toBeNull();

  host.motion = 'full';
  await expect.element(page.getByRole('img', { name: 'Process' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Play' })).toBeVisible();
});

it('S7 renders no storyboard after an invalid spec replacement', async () => {
  const host = await mount();
  host.motion = 'storyboard';
  await expect.element(page.getByRole('img', { name: 'Step 1' })).toBeVisible();
  host.spec = '{"type":"process"}';
  await expect.element(page.getByRole('alert')).toHaveTextContent('data must be an object');
  expect(host.shadowRoot?.querySelector('figure, svg')).toBeNull();
});
