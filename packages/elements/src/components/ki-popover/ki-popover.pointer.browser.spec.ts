import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:080-ki-popover
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-popover.js';

const browserCommands = commands as unknown as {
  emulateHoverCapability: (value: 'none' | null) => Promise<boolean>;
};

beforeAll(() => {
  defineCustomElement();
});

afterEach(async () => {
  await browserCommands.emulateHoverCapability(null);
  document.getElementById('popover-pointer-fixture')?.remove();
  await parkPointer();
});

it('S10 keeps normal density under a coarse pointer and follows the inherited density', async (test) => {
  const emulated = await browserCommands.emulateHoverCapability('none');
  if (
    !emulated &&
    !matchMedia('(pointer: coarse)').matches &&
    !navigator.userAgent.includes('Chrome/')
  ) {
    markBrowserNotApplicable(test, 'This engine does not emulate a coarse pointer');
  }
  await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
  const fixture = document.createElement('main');
  fixture.id = 'popover-pointer-fixture';
  fixture.innerHTML = `<style>${tokensCss}</style>
    <button id="touch-filters" type="button">Filters</button>
    <ki-popover for="touch-filters" label="Filters" open><div id="incidents">Open incidents</div></ki-popover>`;
  document.body.append(fixture);
  await expect.element(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  const surface = fixture
    .querySelector('ki-popover')
    ?.shadowRoot?.querySelector('[part="surface"]');
  if (!surface) throw new Error('The popover has no surface');
  const witness = fixture.querySelector('#incidents');
  if (!witness) throw new Error('The popover has no content');
  const padding = () =>
    witness.getBoundingClientRect().left -
    surface.getBoundingClientRect().left -
    Number.parseFloat(getComputedStyle(surface).borderInlineStartWidth);

  const standardPadding =
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.75;
  expect(padding()).toBeCloseTo(standardPadding, 1);
  fixture.setAttribute('data-ki-density', 'touch');
  await expect.poll(padding).toBeCloseTo(standardPadding, 1);
  fixture.setAttribute('data-ki-density', 'compact');
  await expect.poll(padding).toBeCloseTo(standardPadding * 0.75, 1);
});
