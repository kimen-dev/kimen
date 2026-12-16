import { render } from '@stencil/core';
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { defineCustomElement as defineAlert } from '../dist/components/ki-alert.js';
import { defineCustomElement as defineBadge } from '../dist/components/ki-badge.js';
import { defineCustomElement as defineButton } from '../dist/components/ki-button.js';
import { defineCustomElement as defineProgress } from '../dist/components/ki-progress.js';
import alertMeta, {
  Dismissible,
  IconAndActions,
  RTL,
  Tones as AlertTones,
} from '../src/components/ki-alert/ki-alert.stories';
import badgeMeta, { Tones as BadgeTones } from '../src/components/ki-badge/ki-badge.stories';
import progressMeta, { Playground } from '../src/components/ki-progress/ki-progress.stories';

beforeAll(() => {
  defineAlert();
  defineBadge();
  defineButton();
  defineProgress();
  const style = document.createElement('style');
  style.textContent = tokensCss;
  document.head.append(style);
});

afterEach(() => {
  document.body.replaceChildren();
  document.body.style.removeProperty('margin');
});

const stories = [
  {
    name: 'Alert RTL',
    story: () => RTL.render?.(alertMeta.args, undefined as never),
    part: 'message',
  },
  {
    name: 'Alert Dismissible',
    story: () => Dismissible.render?.(alertMeta.args, undefined as never),
    part: 'dismiss',
  },
  {
    name: 'Alert Icon and Actions',
    story: () => IconAndActions.render?.(alertMeta.args, undefined as never),
    part: 'actions',
  },
  {
    name: 'Alert Tones',
    story: () => AlertTones.render?.(alertMeta.args, undefined as never),
    part: 'message',
  },
  {
    name: 'Badge Tones',
    story: () => BadgeTones.render?.(badgeMeta.args, undefined as never),
    part: 'badge',
  },
  {
    name: 'Progress Playground',
    story: () => Playground.render?.(progressMeta.args, undefined as never),
    part: 'track',
  },
];

it.each(stories)(
  '$name keeps rendered content in the padded canvas at 320px and 1000px',
  async ({ story, part }) => {
    const canvas = document.createElement('main');
    // Match Storybook's centered canvas with a 16px inset on each side.
    canvas.style.cssText = 'margin-inline:16px';
    document.body.style.margin = '0';
    document.body.append(canvas);
    const output = story();
    if (!output) throw new Error('Missing story renderer');
    render(output, canvas);
    const painted = () =>
      [...canvas.querySelectorAll('ki-alert, ki-badge, ki-progress')].flatMap((host) => [
        ...(host.shadowRoot?.querySelectorAll(`[part~="${part}"]`) ?? []),
      ]);

    await page.viewport(320, 800);
    await expect.poll(() => painted()[0]?.checkVisibility()).toBe(true);
    await expect.poll(() => canvas.scrollWidth).toBe(canvas.clientWidth);
    const view = canvas.getBoundingClientRect();
    for (const element of painted()) {
      expect(element.getBoundingClientRect().left).toBeGreaterThanOrEqual(view.left);
      expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(view.right);
    }

    await page.viewport(1000, 800);
    await expect.poll(() => canvas.scrollWidth).toBe(canvas.clientWidth);
  },
);
