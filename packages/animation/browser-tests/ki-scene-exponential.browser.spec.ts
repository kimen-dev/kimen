// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { defineCustomElement } from '../dist/components/ki-scene-exponential.js';
import { definition } from '../src/scenes/exponential.js';
import { changed } from './fixture.js';
import { examples } from './fixtures/compose-time.js';
import { mountScene, runComposeTimeBrowserSuite, stageOf } from './compose-time-fixture.js';

runComposeTimeBrowserSuite({
  id: 'exponential',
  descriptor: definition.descriptor,
  define: defineCustomElement,
  scenarios: ['S29', 'S30', 'S31', 'S32', 'S33', 'S34', 'S35'],
  override: { target: 'l0', peer: 'r0', token: '--ki-scene-mark', property: 'fill' },
});

it('refits a paused clock after a part typography change without advancing it', async () => {
  const scene = await mountScene('exponential', examples.exponential.max);
  await scene.seek(8.4);
  const day = () => {
    const text = stageOf(scene).querySelector<SVGTextElement>(
      'text[part="day"]:not([aria-hidden])',
    );
    if (!text) throw new Error('Missing clock');
    return text;
  };
  const display = day().textContent;
  expect(display).toBe(examples.exponential.max.data.day.replace('{n}', '6'));
  expect(day().getAttribute('textLength')).toBeNull();
  const before = day().getBoundingClientRect().width;
  expect(before).toBeLessThan(600);
  const style = document.createElement('style');
  style.textContent = 'ki-scene-exponential::part(day) { letter-spacing: 12px; }';
  document.body.append(style);
  expect(getComputedStyle(day()).letterSpacing).toBe('12px');
  await expect.poll(() => day().getAttribute('textLength'), { timeout: 2500 }).toBe('600');
  const box = day().getBoundingClientRect();
  const bounds = stageOf(scene).getBoundingClientRect();
  expect(box.left).toBeGreaterThan(bounds.left);
  expect(box.right).toBeLessThan(bounds.right);
  expect(day().textContent).toBe(display);
  expect(
    (page.getByRole('slider', { name: 'Timeline', exact: true }).element() as HTMLInputElement)
      .valueAsNumber,
  ).toBe(8.4);
  style.remove();
  await changed(() => day().getAttribute('textLength') === null);
});
