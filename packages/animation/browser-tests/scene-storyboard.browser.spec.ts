// @spec:274-animation-explainer
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only host token assets.
import tokens from '../../tokens/dist/css/tokens.css?raw';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import { input, mount, playbackPaint } from './fixture.js';
import profile from './fixtures/references/process/four-items/profile.json';

beforeAll(defineCustomElement);
afterEach(() => {
  document.body.replaceChildren();
});

it('S5 renders every authored step-end frame and narration without controls', async () => {
  const style = document.createElement('style');
  style.textContent = tokens;
  document.body.append(style);
  const host = await mount();
  host.motion = 'storyboard';
  await expect.element(page.getByRole('img', { name: 'Step 1' })).toBeVisible();
  const frames = [...(host.shadowRoot?.querySelectorAll('figure') ?? [])];
  expect(frames).toHaveLength(5);
  expect(
    frames.map((frame, index) => {
      const svg = frame.querySelector<SVGSVGElement>('svg[role="img"]');
      if (!svg) throw new Error('Missing storyboard frame');
      expect(svg.getAttribute('aria-label')).toBe(`Step ${String(index + 1)}`);
      return scenePaintRecords(svg);
    }),
  ).toEqual(await playbackPaint(input, profile.times));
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
  const alert = page.getByRole('alert');
  await expect.element(alert).toBeVisible();
  await expect.element(alert.getByText('data must be an object', { exact: true })).toBeVisible();
  await expect
    .element(alert.getByText('say must be a list of strings, one per step', { exact: true }))
    .toBeVisible();
  expect(host.shadowRoot?.querySelector('figure, svg')).toBeNull();
});
