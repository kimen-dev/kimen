import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import {
  byPart,
  findDeep,
  installKimen,
  mount,
  resetRoot,
  THEMES,
  themeDocument,
  uninstallKimen,
  unmountAll,
} from './modes';

const COLOR = 'rgb(35, 91, 123)';
const SHADOW = `${COLOR} 1px 2px 3px 4px`;

function expectPaint(
  ancestor: HTMLElement,
  part: Element,
  token: string,
  property: string,
  value: string,
): void {
  expect(getComputedStyle(part).getPropertyValue(property), token).not.toBe(value);
  ancestor.style.setProperty(`--ki-${token}`, value);
  expect(getComputedStyle(part).getPropertyValue(property), token).toBe(value);
  ancestor.style.removeProperty(`--ki-${token}`);
}

beforeAll(installKimen);
afterEach(() => {
  unmountAll();
  resetRoot();
});
afterAll(uninstallKimen);

describe.each(THEMES)('published navigation tokens in %s', (theme) => {
  it('passes the breadcrumb radius from an ancestor to both overflow controls', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(`
      <ki-breadcrumb max-items="4">
        <ki-breadcrumb-item href="#one">One</ki-breadcrumb-item>
        <ki-breadcrumb-item href="#two">Two</ki-breadcrumb-item>
        <ki-breadcrumb-item href="#three">Three</ki-breadcrumb-item>
        <ki-breadcrumb-item href="#four">Four</ki-breadcrumb-item>
        <ki-breadcrumb-item>Five</ki-breadcrumb-item>
      </ki-breadcrumb>
    `);
    const overflow = page.getByRole('button', { name: /more levels/ });
    await expect.element(overflow).toBeVisible();
    const trigger = overflow.element() as HTMLButtonElement;
    trigger.click();
    await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');
    const parts = [
      trigger,
      findDeep(fixture, byPart('menu-item')),
      findDeep(fixture, byPart('link')),
    ];
    const radii = () => parts.map((part) => getComputedStyle(part).borderTopLeftRadius);
    fixture.style.setProperty('--ki-breadcrumb-radius', '11px');
    const before = radii().map(Number.parseFloat);
    fixture.style.setProperty('--ki-breadcrumb-radius', '23px');
    expect(radii().map(Number.parseFloat)).toEqual(before.map((value) => value + 12));

    const menu = findDeep(fixture, byPart('menu'));
    expectPaint(fixture, menu, 'breadcrumb-menu-bg', 'background-color', COLOR);
    expectPaint(fixture, menu, 'breadcrumb-menu-radius', 'border-start-start-radius', '13px');
    expectPaint(fixture, menu, 'breadcrumb-menu-shadow', 'box-shadow', SHADOW);
  });

  it('passes a card hover shadow to its elevated primary-action surface', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-card interactive variant="elevated"><h3 slot="header">Read</h3></ki-card>',
    );
    const surface = findDeep(fixture, byPart('card'));
    fixture.style.setProperty('--ki-card-hover-shadow', SHADOW);
    await userEvent.hover(surface);
    expect(getComputedStyle(surface).boxShadow).toContain(SHADOW);
  });

  it('passes the list-item radius from an ancestor to the notification action', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount('<ki-notification-center></ki-notification-center>');
    const center = fixture.querySelector('ki-notification-center');
    if (!center) throw new Error('Missing notification center');
    center.items = [{ id: 'release', title: 'Release notes', read: false }];
    center.open = true;
    const action = () => findDeep(center, (element) => element.classList.contains('row-action'));
    await expect.element(page.getByRole('button', { name: /Release notes/u })).toBeVisible();
    fixture.style.setProperty('--ki-list-item-interactive-radius', '11px');
    const before = Number.parseFloat(getComputedStyle(action()).borderTopLeftRadius);
    fixture.style.setProperty('--ki-list-item-interactive-radius', '23px');
    expect(Number.parseFloat(getComputedStyle(action()).borderTopLeftRadius)).toBe(before + 12);
    const panel = findDeep(center, byPart('panel'));
    expectPaint(fixture, panel, 'notification-center-panel-bg', 'background-color', COLOR);
    expectPaint(fixture, panel, 'notification-center-panel-fg', 'color', COLOR);
    expectPaint(fixture, panel, 'notification-center-panel-width', 'inline-size', '255px');
  });
  const surfaces = [
    ['details', '<ki-details summary="Title" open>Body</ki-details>', '.panel'],
    ['list', '<ki-list><ki-list-item>Row</ki-list-item></ki-list>', '[part="list"]'],
    ['sidebar', '<ki-sidebar></ki-sidebar>', '[part="nav"]'],
    ['top-nav', '<ki-top-nav></ki-top-nav>', '[part="bar"]'],
    [
      'app-bar',
      '<ki-top-nav variant="app-bar" screen-title="Release"></ki-top-nav>',
      '[part="bar"]',
    ],
    ['tree', '<ki-tree><ki-tree-item>Row</ki-tree-item></ki-tree>', '[part="base"]'],
  ] as const;

  it.each(surfaces)(
    'passes the %s surface token from an ancestor',
    async (family, html, selector) => {
      themeDocument(theme, 'light');
      const fixture = await mount(html);
      const surface = findDeep(fixture, (element) => element.matches(selector));
      expectPaint(fixture, surface, `${family}-bg`, 'background-color', COLOR);
      if (family === 'details' || family === 'list' || family === 'sidebar' || family === 'tree') {
        expectPaint(fixture, surface, `${family}-radius`, 'border-start-start-radius', '13px');
      }
    },
  );

  it('passes disclosure tokens to the details body and summary', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount('<ki-details summary="Title" open>Body</ki-details>');
    const body = findDeep(fixture, (element) => element.classList.contains('body'));
    const summary = findDeep(fixture, (element) => element.classList.contains('summary'));
    expectPaint(fixture, body, 'details-body-bg', 'background-color', COLOR);
    expectPaint(fixture, summary, 'details-summary-padding-block', 'padding-block-start', '11px');
    await userEvent.hover(summary);
    expectPaint(fixture, summary, 'details-summary-hover-bg', 'background-color', COLOR);
  });

  it('passes the mobile bar and destination tokens to their painted parts', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-mobile-nav variant="floating"><ki-mobile-nav-item href="#home" icon-name="house">Home</ki-mobile-nav-item></ki-mobile-nav>',
    );
    const link = findDeep(fixture, byPart('link'));
    const indicator = findDeep(fixture, byPart('indicator'));
    const label = findDeep(fixture, byPart('label'));
    const bar = findDeep(fixture, byPart('bar'));

    fixture.style.setProperty('--ki-mobile-nav-height', '70px');
    const prior = Number.parseFloat(getComputedStyle(bar).minBlockSize);
    fixture.style.setProperty('--ki-mobile-nav-height', '92px');
    expect(Number.parseFloat(getComputedStyle(bar).minBlockSize)).toBe(prior + 22);
    expectPaint(fixture, link, 'mobile-nav-item-radius', 'border-start-start-radius', '13px');
    expectPaint(fixture, link, 'mobile-nav-item-target-min', 'min-block-size', '61px');
    expectPaint(fixture, label, 'mobile-nav-item-font-size', 'font-size', '19px');
    expectPaint(fixture, indicator, 'mobile-nav-item-icon-size', 'font-size', '27px');
    fixture.style.setProperty('--ki-mobile-nav-item-gap', '19px');
    expect(getComputedStyle(link).gap).toBe('19px');
    expect(Number.parseFloat(getComputedStyle(link).paddingBlockStart)).toBeGreaterThan(15);
  });

  it.runIf(theme === 'onmars')(
    'passes standalone Details geometry and paint from Button tokens',
    async () => {
      themeDocument(theme, 'light');
      const fixture = await mount('<ki-details summary="Title">Body</ki-details>');
      const summary = findDeep(fixture, (element) => element.classList.contains('summary'));
      expectPaint(fixture, summary, 'button-secondary-neutral-rest-bg', 'background-color', COLOR);
      expectPaint(fixture, summary, 'button-sm-radius', 'border-start-start-radius', '13px');
      expectPaint(fixture, summary, 'button-sm-height', 'min-block-size', '47px');
    },
  );

  it('passes selected and unselected tab hover tokens through the wrapper', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-tabs><ki-tab id="chosen" selected>Chosen</ki-tab><ki-tab id="other">Other</ki-tab></ki-tabs>',
    );
    for (const [id, state] of [
      ['chosen', 'selected'],
      ['other', 'unselected'],
    ] as const) {
      const host = findDeep(fixture, (element) => element.id === id);
      await userEvent.hover(host);
      expectPaint(fixture, host, `tab-${state}-hover-bg`, 'background-color', COLOR);
    }
  });

  it('passes pagination arrow foreground and hover tokens to the real IconButton', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-pagination style="inline-size:560px" page="3" pages="7"></ki-pagination>',
    );
    const next = findDeep(fixture, (element) => element.matches('.wide [part="next"]'));
    const button = findDeep(next, byPart('button'));
    expectPaint(fixture, button, 'pagination-arrow-fg', 'color', COLOR);
    await userEvent.hover(button);
    expectPaint(fixture, button, 'pagination-arrow-hover-fg', 'color', COLOR);
    expectPaint(fixture, button, 'pagination-arrow-hover-bg', 'background-color', COLOR);
  });

  it('passes the scroller offset and shadow tokens to the focused viewport', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-scroller label="Records" style="block-size:60px"><div style="block-size:240px">Records</div></ki-scroller>',
    );
    const viewport = findDeep(fixture, byPart('viewport'));
    await userEvent.tab();
    await expect.poll(() => viewport.matches(':focus-visible')).toBe(true);
    expectPaint(fixture, viewport, 'scroller-focus-ring-offset', 'outline-offset', '7px');
    expectPaint(fixture, viewport, 'scroller-focus-ring-shadow', 'box-shadow', SHADOW);
  });
});

it('uses the nearest built-in theme for paint inside shadow roots', async () => {
  themeDocument('onmars', 'light');
  const fixture = await mount(`
    <ki-list id="onmars"><ki-list-item>Row</ki-list-item></ki-list>
    <section data-ki-theme="material3">
      <ki-list id="material"><ki-list-item>Row</ki-list-item></ki-list>
      <section data-ki-theme="onmars">
        <ki-list id="nested"><ki-list-item>Row</ki-list-item></ki-list>
      </section>
    </section>
  `);
  const border = (id: string) => {
    const host = findDeep(fixture, (element) => element.id === id);
    return getComputedStyle(findDeep(host, byPart('list'))).borderBlockStartWidth;
  };
  expect(border('onmars')).toBe('1px');
  expect(border('material')).toBe('0px');
  expect(border('nested')).toBe('1px');
});
