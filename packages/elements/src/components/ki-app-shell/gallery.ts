import { expect } from 'vitest';
import { settleEntryMotion } from '../../../browser-tests/axe';
import { settleFrames } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';
import { activeElementThroughShadow } from '../../utils/shadow-focus';
import { layoutsHtml, navigationDrawerHtml } from './examples';

export default {
  width: 900,
  html: layoutsHtml,
} satisfies VisualGallery;

export const drawerGallery = {
  width: 380,
  minHeight: 420,
  html: navigationDrawerHtml,
  prepare: async (target: HTMLElement) => {
    const shell = target.querySelector('ki-app-shell');
    const trigger = () =>
      shell?.shadowRoot
        ?.querySelector('[part="mobile-trigger"]')
        ?.shadowRoot?.querySelector('button');
    await expect
      .poll(trigger, { message: 'Compact navigation trigger' })
      .toBeInstanceOf(HTMLButtonElement);
    trigger()?.click();

    // The trigger schedules a shell update. Wait for the drawer and its scrim
    // to enter the top layer before settling the fade that runs under reduced motion.
    await expect
      .poll(() =>
        shell?.shadowRoot?.querySelector('ki-drawer')?.shadowRoot?.querySelector('dialog:modal'),
      )
      .toBeInstanceOf(HTMLDialogElement);
    await settleEntryMotion();

    // Capture the drawer at rest. The keyboard contract covers drawer focus.
    const focused = activeElementThroughShadow(target.ownerDocument);
    if (focused instanceof HTMLElement) focused.blur();
    await settleFrames(2);
  },
} satisfies VisualGallery;
