import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:115-ki-conversation
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-conversation.js';

const style = document.createElement('style');
const fixture = document.createElement('main');
const browserCommands = commands as unknown as {
  emulateHoverCapability: (capability: 'none' | null) => Promise<boolean>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  defineCustomElement();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

it('S15 gives the jump control a touch-sized hit target', async (test) => {
  try {
    await browserCommands.emulateReducedMotion('reduce');
    if (!(await browserCommands.emulateHoverCapability('none'))) {
      markBrowserNotApplicable(test, 'this engine cannot emulate a coarse pointer');
    }
    await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
    fixture.innerHTML = `
    <ki-conversation stick-to-bottom style="block-size:180px">
      <div style="min-block-size:400px">Earlier messages</div>
    </ki-conversation>
  `;
    await expect.element(page.getByRole('log')).toBeVisible();
    const root = fixture.querySelector('ki-conversation')?.shadowRoot;
    const viewport = root?.querySelector<HTMLElement>('[part="log"]');
    if (!root || !viewport) throw new Error('The conversation log part is missing');
    await expect.poll(() => viewport.scrollTop).toBeGreaterThan(0);
    viewport.scrollTop = 0;

    const jump = page.getByRole('button', { name: 'Jump to latest' });
    await expect.element(jump).toBeVisible();
    const control = root.querySelector('[part="jump"]');
    if (!control) throw new Error('The jump part is missing');
    const { left, top, width, height } = jump.element().getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    // Sample just inside a 44 px target's edges. Hits on the slotted label and
    // arrow resolve to light-DOM nodes of the jump part, so test containment
    // there rather than inside the button's own shadow tree.
    const edge = 21.5;
    const hits = [
      root.elementFromPoint(x - edge, y),
      root.elementFromPoint(x + edge, y),
      root.elementFromPoint(x, y - edge),
      root.elementFromPoint(x, y + edge),
    ];
    expect(hits.map((hit) => hit !== null && control.contains(hit))).toEqual([
      true,
      true,
      true,
      true,
    ]);
  } finally {
    await browserCommands.emulateHoverCapability(null);
    await browserCommands.emulateReducedMotion(null);
  }
});
