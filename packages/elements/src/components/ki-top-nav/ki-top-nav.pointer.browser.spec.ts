import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:105-ki-top-nav
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';

import { parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineButton } from '../../../dist/components/ki-button.js';
import { defineCustomElement as defineIconButton } from '../../../dist/components/ki-icon-button.js';
import { defineCustomElement } from '../../../dist/components/ki-top-nav.js';

const media = commands as unknown as {
  emulateHoverCapability: (value: 'none' | null) => Promise<boolean>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};
const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  defineIconButton();
  defineButton();
  styles.textContent = tokensCss + material3Css;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await media.emulateHoverCapability(null);
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

it('S19: sizes the collapsed navigation trigger for a coarse pointer', async (test) => {
  if (!(await media.emulateHoverCapability('none'))) {
    if (navigator.userAgent.includes('Chrome/'))
      throw new Error('Chromium could not emulate a coarse pointer');
    markBrowserNotApplicable(test, 'This browser cannot emulate a coarse primary pointer');
  }
  await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
  fixture.innerHTML =
    '<ki-top-nav style="inline-size: 21rem"><a href="#overview">Overview</a></ki-top-nav>';
  const trigger = page.getByRole('button', { name: 'Open navigation' });
  await expect.element(trigger).toBeVisible();
  const { width, height } = trigger.element().getBoundingClientRect();
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
});

// Integrator feedback 0.1.1, item 3: a collapsed bar laid edge to edge widened
// the page by a pixel. A button's status region sits 1px past its inline end,
// an icon button's touch target reaches 2px past its square on a coarse
// pointer, and the trigger grew to 44px while its landmark could shrink
// below it.
it('S2: a collapsed bar never reaches past its own box on a coarse pointer', async (test) => {
  if (!(await media.emulateHoverCapability('none'))) {
    if (navigator.userAgent.includes('Chrome/'))
      throw new Error('Chromium could not emulate a coarse pointer');
    markBrowserNotApplicable(test, 'This browser cannot emulate a coarse primary pointer');
  }
  await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
  fixture.innerHTML = `<div style="inline-size: 22rem; overflow-x: auto">
    <ki-top-nav style="--ki-top-nav-padding-inline: 0">
      <a slot="brand" href="#home">Gate-Driven Development</a>
      <a href="#docs">Documentation</a>
      <a href="#guide">Guide</a>
      <a slot="actions" href="#es">Español</a>
      <ki-icon-button slot="actions" label="Switch theme"></ki-icon-button>
    </ki-top-nav>
  </div>`;
  const scroller = fixture.firstElementChild as HTMLElement;
  const trigger = page.getByRole('button', { name: 'Open navigation' });
  await expect.element(trigger).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Switch theme' })).toBeVisible();

  const host = scroller.querySelector('ki-top-nav');
  const nav = host?.shadowRoot?.querySelector('nav')?.getBoundingClientRect();
  const actions = host?.shadowRoot?.querySelector('.actions')?.getBoundingClientRect();
  const box = trigger.element().getBoundingClientRect();
  // The trigger keeps its whole target inside its landmark, clear of the actions.
  expect(box.left).toBeGreaterThanOrEqual((nav?.left ?? 0) - 0.5);
  expect(box.right).toBeLessThanOrEqual((nav?.right ?? 0) + 0.5);
  expect(box.right).toBeLessThanOrEqual(actions?.left ?? 0);
  // And nothing in the row widens the page.
  expect(scroller.scrollWidth).toBe(scroller.clientWidth);
});

it.for(['header', 'app-bar'] as const)(
  'S36 preserves six pixels of block clearance for coarse-pointer targets in %s mode',
  async (variant, test) => {
    try {
      if (!(await media.emulateHoverCapability('none'))) {
        if (navigator.userAgent.includes('Chrome/'))
          throw new Error('Chromium could not emulate a coarse pointer');
        markBrowserNotApplicable(test, 'This browser cannot emulate a coarse primary pointer');
      }
      await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
      const target = 'type="button" style="min-block-size:44px;min-inline-size:44px"';
      const actions = ['Share', 'Pin', 'Edit', 'Export']
        .map((name) => `<button slot="actions" ${target}>${name}</button>`)
        .join('');
      fixture.innerHTML = `<ki-top-nav variant="${variant}" title="Releases" sticky style="inline-size: 21rem">
        <a href="#overview">Overview</a>
        ${variant === 'header' ? `<button slot="actions" ${target}>Share</button>` : `<button slot="leading" ${target}>Back</button>${actions}`}
      </ki-top-nav><ki-button size="xl">Reference</ki-button>`;
      const menu = page.getByRole('button', {
        name: variant === 'header' ? 'Open navigation' : 'More actions',
      });
      const reference = page.getByRole('button', { name: 'Reference' });
      await expect.element(menu).toBeVisible();
      await expect.element(reference).toBeVisible();
      const surface = fixture
        .querySelector('ki-top-nav')
        ?.shadowRoot?.querySelector('[part="bar"]');
      if (!surface) throw new Error('Missing bar surface');
      const bar = surface.getBoundingClientRect();
      expect(bar.height).toBeCloseTo(reference.element().getBoundingClientRect().height);
      const controls = [menu, page.getByRole('button', { name: 'Share' })];
      if (variant === 'app-bar') controls.push(page.getByRole('button', { name: 'Back' }));
      for (const control of controls) {
        await expect.element(control).toBeVisible();
        const box = control.element().getBoundingClientRect();
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
        expect(Math.min(box.top - bar.top, bar.bottom - box.bottom)).toBeGreaterThanOrEqual(6);
        expect(Math.min(box.left - bar.left, bar.right - box.right)).toBeGreaterThanOrEqual(4);
      }
    } finally {
      await media.emulateHoverCapability(null);
    }
  },
);

for (const theme of ['onmars', 'material3']) {
  it.for(['wrapped links', 'disclosure links', 'overflow actions'] as const)(
    `S39: sizes %s for fine and coarse pointers in ${theme}`,
    async (surface, test) => {
      try {
        if (!(await media.emulateHoverCapability(null))) {
          if (navigator.userAgent.includes('Chrome/'))
            throw new Error('Chromium could not emulate pointer capabilities');
          markBrowserNotApplicable(test, 'This browser cannot emulate a coarse primary pointer');
        }
        await expect.poll(() => matchMedia('(pointer: fine)').matches).toBe(true);
        await media.emulateReducedMotion('reduce');
        const attributes = `data-ki-theme="${theme}" style="inline-size: 375px"`;
        const destinations = `
          <a slot="brand" href="#home">Gate-Driven Development</a>
          <a href="#overview">Overview</a><a href="#projects">Projects</a>
          <a href="#settings">Settings</a>
          <button type="button" slot="actions">Account</button>`;
        const actions = ['Share', 'Edit', 'Pin', 'Archive', 'Export']
          .map((name) => `<button type="button" slot="actions">${name}</button>`)
          .join('');
        const links = page.getByRole('link', { name: /^(Overview|Projects|Settings)$/ });
        const overflowItems = page.getByRole('menuitem', { name: /^(Archive|Export)$/ });
        const layouts = {
          'wrapped links': {
            html: `<ki-top-nav collapse-at="none" ${attributes}>${destinations}</ki-top-nav>`,
            targets: links,
            count: 3,
          },
          'disclosure links': {
            html: `<ki-top-nav collapse-at="400px" ${attributes}>${destinations}</ki-top-nav>`,
            targets: links,
            count: 3,
          },
          'overflow actions': {
            html: `<ki-top-nav variant="app-bar" title="Releases" ${attributes}>${actions}</ki-top-nav>`,
            targets: overflowItems,
            count: 2,
          },
        };
        const { html, targets, count } = layouts[surface];
        fixture.innerHTML = html;
        if (surface === 'wrapped links') {
          const overview = page.getByRole('link', { name: 'Overview' });
          const account = page.getByRole('button', { name: 'Account' });
          await expect.element(overview).toBeVisible();
          await expect.element(account).toBeVisible();
          await expect
            .poll(
              () =>
                overview.element().getBoundingClientRect().top -
                account.element().getBoundingClientRect().bottom,
            )
            .toBeGreaterThanOrEqual(0);
        } else {
          const name = surface === 'disclosure links' ? 'Open navigation' : 'More actions';
          await page.getByRole('button', { name }).click();
        }
        await expect.element(targets).toHaveLength(count);
        const heights = () =>
          targets.elements().map((target) => target.getBoundingClientRect().height);
        for (const target of targets.elements()) {
          expect(getComputedStyle(target).minBlockSize).toBe('24px');
        }
        expect(Math.min(...heights())).toBeGreaterThanOrEqual(24);
        expect(Math.max(...heights())).toBeLessThan(44);

        if (!(await media.emulateHoverCapability('none')))
          throw new Error('Could not switch to a coarse primary pointer');
        await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
        await expect.element(targets).toHaveLength(count);
        await expect.poll(() => Math.min(...heights())).toBeGreaterThanOrEqual(44);
      } finally {
        await media.emulateHoverCapability(null);
        await media.emulateReducedMotion(null);
      }
    },
  );
}
