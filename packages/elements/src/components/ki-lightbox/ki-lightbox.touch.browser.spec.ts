// @spec:235-ki-lightbox
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it } from 'vitest';
import { commands, server } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import {
  displayed,
  expectOneAdvance,
  stageOf,
  swipeGallery,
} from '../../../browser-tests/ki-lightbox-swipe.fixture';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
import { swipeImages } from './gallery';

const browser = commands as unknown as {
  swipeWithCoarsePointer(selector: string): Promise<void>;
};

it('S4: a trusted touch swipe advances the viewer by one image', async (context) => {
  if (server.browser !== 'chromium') {
    // The pinned Touchscreen exposes tap even with hasTouch enabled.
    // A dispatched TouchEvent is untrusted. See the release device checklist
    // for the trusted touch gesture on Firefox and Safari hardware.
    markBrowserNotApplicable(context, 'trusted-touch-swipe');
  }
  defineAllComponents();
  const fixture = document.createElement('main');
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
  const { viewer, changes } = swipeGallery(fixture);
  await displayed(viewer, swipeImages[0].alt, swipeImages[0].src);
  const stage = stageOf(viewer);
  let capturedTouch = false;
  stage.addEventListener('gotpointercapture', (event) => {
    capturedTouch = event.isTrusted && event.pointerType === 'touch';
  });
  await browser.swipeWithCoarsePointer('ki-lightbox [part="stage"]');
  expect(capturedTouch).toBe(true);
  await expectOneAdvance(viewer, changes);
});
