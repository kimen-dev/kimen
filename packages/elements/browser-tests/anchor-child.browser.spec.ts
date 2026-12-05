// @spec:009-ki-card
// @spec:092-ki-stepper
// @spec:100-ki-pagination
// @spec:104-ki-fab
// @spec:110-ki-sources
// @spec:128-ki-fab-menu
import baseCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from './axe';
import {
  installKimen,
  loadOwnTheme,
  mount,
  resetRoot,
  SCHEMES,
  THEMES,
  themeDocument,
  uninstallKimen,
  unmountAll,
} from './modes';
import { expectFocused } from './release-focus';

const browserCommands = commands as unknown as {
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
  ariaSnapshotByRole: (role: 'list', name: string) => Promise<string>;
};

const authoredStepper =
  '<ki-stepper label="Setup" orientation="vertical"><ki-step state="done" href="#generated"><a href="#account">Account</a></ki-step><ki-step state="current">Review</ki-step></ki-stepper>';

const cases = [
  {
    tag: 'ki-card',
    scenarios: ['S10', 'S11', 'S12', 'S13', 'S14'],
    markup:
      '<ki-card href="#generated"><a slot="header" href="#project" aria-current="page">Project</a><p>Overview</p></ki-card>',
    generated: '<ki-card href="#project"><h3 slot="header">Project</h3><p>Overview</p></ki-card>',
    surfaceOwner: 'ki-card',
    surfacePart: 'card',
    name: 'Project',
    href: '#project',
  },
  {
    tag: 'ki-step',
    scenarios: ['S13', 'S14', 'S15', 'S16', 'S17'],
    markup: authoredStepper,
    generated:
      '<ki-stepper label="Setup" orientation="vertical"><ki-step state="done" href="#account">Account</ki-step><ki-step state="current">Review</ki-step></ki-stepper>',
    surfaceOwner: 'ki-stepper',
    surfacePart: 'title',
    name: 'Account',
    href: '#account',
  },
  {
    tag: 'ki-pagination',
    scenarios: ['S16', 'S17', 'S18', 'S19', 'S20'],
    markup:
      '<ki-pagination style="inline-size: 40rem" pages="3" page="2" href-template="?generated={page}"><a slot="previous" href="?page=1">Previous</a><a href="?page=2" aria-current="page">2</a><a slot="next" href="?page=3">Next</a></ki-pagination>',
    generated:
      '<ki-pagination style="inline-size: 40rem" pages="3" page="2" href-template="?page={page}"></ki-pagination>',
    surfaceOwner: 'ki-pagination',
    surfacePart: 'next',
    name: 'Next',
    href: '?page=3',
  },
  {
    tag: 'ki-fab',
    scenarios: ['S25', 'S26', 'S27', 'S28', 'S29'],
    markup:
      '<ki-fab label="Generated" icon-name="plus" href="#generated"><a href="#compose">Compose</a></ki-fab>',
    generated: '<ki-fab label="Compose" icon-name="plus" href="#compose"></ki-fab>',
    surfaceOwner: 'ki-fab',
    surfacePart: 'control',
    name: 'Compose',
    href: '#compose',
  },
  {
    tag: 'ki-source',
    scenarios: ['S22', 'S23', 'S24', 'S25', 'S26'],
    markup:
      '<ki-sources open><ki-source id="study" href="/generated" title="Generated"><a href="/study">Study</a></ki-source></ki-sources>',
    generated:
      '<ki-sources open><ki-source id="study" href="/study" title="Study"></ki-source></ki-sources>',
    surfaceOwner: 'ki-sources',
    surfacePart: 'source',
    name: 'Study',
    href: '/study',
  },
  {
    tag: 'ki-fab-menu-item',
    scenarios: ['S25', 'S26', 'S27', 'S28', 'S29'],
    markup:
      '<ki-fab-menu label="Create" scrim="false"><ki-fab-menu-item>New message</ki-fab-menu-item><ki-fab-menu-item icon-name="plus" href="#generated"><a href="#event">New event</a></ki-fab-menu-item></ki-fab-menu>',
    generated:
      '<ki-fab-menu label="Create" scrim="false"><ki-fab-menu-item>New message</ki-fab-menu-item><ki-fab-menu-item icon-name="plus" href="#event">New event</ki-fab-menu-item></ki-fab-menu>',
    surfaceOwner: 'ki-fab-menu-item',
    surfacePart: 'control',
    name: 'New event',
    href: '#event',
  },
] as const;

function anchorIn(root: ParentNode, href: string): HTMLAnchorElement {
  const anchor = root.querySelector<HTMLAnchorElement>(`a[href="${href}"]`);
  if (!anchor) throw new Error(`Author link ${href} missing`);
  return anchor;
}

function partIn(fixture: HTMLElement, tag: string, part: string): HTMLElement {
  const hosts = [...fixture.querySelectorAll(tag)];
  const control = hosts
    .at(-1)
    ?.shadowRoot?.querySelector<HTMLElement>(`[part="${part}"]:not(.narrow [part])`);
  if (!control) throw new Error(`Missing ${tag} part ${part}`);
  return control;
}

function paint(element: HTMLElement, outline = getComputedStyle(element)): string[] {
  const style = getComputedStyle(element);
  return [
    style.backgroundColor,
    style.backgroundImage,
    style.color,
    style.borderBlockStartColor,
    style.borderBlockStartWidth,
    style.borderStartStartRadius,
    style.boxShadow,
    outline.outlineWidth,
    outline.outlineStyle,
  ];
}

function recordedClick(fixture: HTMLElement, anchor: HTMLAnchorElement) {
  const clicks: { target: EventTarget | null; href: string }[] = [];
  // Prevent navigation after the component and menu have handled the click.
  fixture.addEventListener('click', (event) => {
    event.preventDefault();
    clicks.push({ target: event.target, href: anchor.href });
  });
  return clicks;
}

async function nextTab(): Promise<void> {
  const macWebKit = server.browser === 'webkit' && server.platform === 'darwin';
  await userEvent.keyboard(macWebKit ? '{Alt>}{Tab}{/Alt}' : '{Tab}');
}

beforeAll(installKimen);
afterAll(uninstallKimen);
afterEach(() => {
  unmountAll();
  resetRoot();
});

for (const testCase of cases) {
  const { tag, scenarios, markup, generated, name, href, surfaceOwner, surfacePart } = testCase;
  const menu = tag === 'ki-fab-menu-item';

  describe(tag, () => {
    it(`${scenarios[0]} keeps the authored node and URL as the activation target`, async () => {
      const fixture = await mount(markup);
      if (menu) {
        await page.getByRole('button', { name: 'Create' }).click();
        await expect.element(page.getByRole('menuitem', { name, exact: true })).toBeVisible();
      }
      const anchor = anchorIn(fixture, href);
      const link = page.getByRole(menu ? 'menuitem' : 'link', { name, exact: true });
      expect(link.element()).toBe(anchor);
      const clicks = recordedClick(fixture, anchor);
      // The card and source surfaces also activate at their chrome edges.
      if (tag === 'ki-card' || tag === 'ki-source') {
        const surface = partIn(fixture, surfaceOwner, surfacePart);
        await page.elementLocator(surface).click({ position: { x: 5, y: 5 } });
        if (tag === 'ki-card') expect(getComputedStyle(surface).outlineStyle).toBe('none');
      } else {
        await link.click();
      }
      expect(clicks).toEqual([{ target: anchor, href: new URL(href, anchor.baseURI).href }]);
      const owner = tag === 'ki-step' ? fixture.querySelector('ki-stepper') : anchor.parentElement;
      const selector = tag === 'ki-step' ? 'a[part="title"]' : 'a, button';
      expect(owner?.shadowRoot?.querySelector(selector)).toBeNull();
    });

    it(`${scenarios[1]} follows the sequential or menu keyboard path`, async () => {
      const fixture = await mount(
        `<button tabindex="0">Before</button>${markup}<button tabindex="0">After</button>`,
      );
      const anchor = anchorIn(fixture, href);
      const before = page.getByRole('button', { name: 'Before' }).element() as HTMLElement;
      before.focus();
      await nextTab();

      if (menu) {
        await userEvent.keyboard('{ArrowDown}');
        const command = page.getByRole('menuitem', { name: 'New message' });
        await expect.poll(() => command.element().matches(':focus')).toBe(true);
        await userEvent.keyboard('{ArrowDown}');
        await expect.poll(() => document.activeElement).toBe(anchor);
        await userEvent.keyboard('{Escape}');
        const trigger = page.getByRole('button', { name: 'Create' });
        await expect.poll(() => trigger.element().matches(':focus')).toBe(true);
        await userEvent.keyboard('{ArrowUp}');
        await expect.poll(() => document.activeElement).toBe(anchor);
        const clicks = recordedClick(fixture, anchor);
        await userEvent.keyboard(' ');
        expect(clicks).toEqual([{ target: anchor, href: anchor.href }]);
        await nextTab();
      } else {
        if (tag === 'ki-source') await nextTab();
        if (tag === 'ki-pagination') {
          expect(document.activeElement).toBe(anchorIn(fixture, '?page=1'));
          await nextTab();
          expect(document.activeElement).toBe(anchorIn(fixture, '?page=2'));
          await nextTab();
        }
        expect(document.activeElement).toBe(anchor);
        const card = tag === 'ki-card' ? partIn(fixture, surfaceOwner, surfacePart) : undefined;
        if (card) await expect.poll(() => getComputedStyle(card).outlineStyle).toBe('solid');
        await nextTab();
        if (card) await expect.poll(() => getComputedStyle(card).outlineStyle).toBe('none');
      }
      await expectFocused(page.getByRole('button', { name: 'After' }));
    });

    it.each(THEMES)(`${scenarios[2]} exposes the authored name and state in %s`, async (theme) => {
      for (const scheme of SCHEMES) {
        for (const contrast of ['no-preference', 'more']) {
          themeDocument(theme, scheme);
          document.documentElement.setAttribute('data-ki-contrast', contrast);
          const fixture = await mount(markup);
          try {
            if (menu) {
              await page.getByRole('button', { name: 'Create' }).click();
              await expect.element(page.getByRole('menuitem', { name, exact: true })).toBeVisible();
            }
            const link = page.getByRole(menu ? 'menuitem' : 'link', {
              name,
              exact: true,
            });
            expect(link.element()).toBe(anchorIn(fixture, href));
            if (tag === 'ki-fab') expect(getComputedStyle(link.element()).fontSize).toBe('0px');
            if (tag === 'ki-card') expect(link.element().getAttribute('aria-current')).toBe('page');
            if (tag === 'ki-pagination')
              expect(anchorIn(fixture, '?page=2').getAttribute('aria-current')).toBe('page');
            if (tag === 'ki-step')
              expect(
                partIn(fixture, 'ki-stepper', 'list').querySelector('[aria-current="step"]'),
              ).not.toBeNull();
            await expectAccessible(fixture);
          } finally {
            fixture.remove();
            resetRoot();
          }
        }
      }
    });

    it.each(THEMES)(`${scenarios[3]} matches the generated link's states in %s`, async (theme) => {
      for (const scheme of SCHEMES) {
        themeDocument(theme, scheme);
        const sample = async (html: string, authored: boolean) => {
          const fixture = await mount(html);
          try {
            if (menu) await page.getByRole('button', { name: 'Create' }).click();
            await parkPointer();
            const surface =
              authored && !['ki-card', 'ki-source'].includes(tag)
                ? anchorIn(fixture, href)
                : partIn(fixture, surfaceOwner, surfacePart);
            const link = authored
              ? anchorIn(fixture, href)
              : (page
                  .getByRole(menu ? 'menuitem' : 'link', {
                    name:
                      tag === 'ki-pagination'
                        ? 'Next page'
                        : tag === 'ki-step'
                          ? /^Account\s*, Completed$/u
                          : name,
                    exact: true,
                  })
                  .element() as HTMLElement);
            const outline = () =>
              authored && tag === 'ki-source' ? getComputedStyle(link, '::after') : undefined;
            const rest = paint(surface, outline());
            const titleWeight = tag === 'ki-card' ? getComputedStyle(link).fontWeight : undefined;
            const icon = menu ? partIn(fixture, tag, 'icon') : undefined;
            const iconInset = icon
              ? icon.getBoundingClientRect().left - link.getBoundingClientRect().left
              : undefined;
            await page.elementLocator(link).hover();
            const hover = paint(surface, outline());
            await parkPointer();
            if (menu) {
              await userEvent.keyboard('{ArrowDown}');
              await expect.poll(() => link.matches(':focus')).toBe(true);
            } else {
              await nextTab();
              link.focus();
            }
            expect(link.matches(':focus-visible')).toBe(true);
            if (tag === 'ki-card') {
              await expect.poll(() => getComputedStyle(surface).outlineStyle).toBe('solid');
            }
            return { rest, hover, focus: paint(surface, outline()), titleWeight, iconInset };
          } finally {
            fixture.remove();
          }
        };
        const { iconInset: authoredInset, ...authoredPaint } = await sample(markup, true);
        const { iconInset: generatedInset, ...generatedPaint } = await sample(generated, false);
        expect(authoredPaint).toEqual(generatedPaint);
        if (authoredInset !== undefined && generatedInset !== undefined) {
          expect(authoredInset).toBeCloseTo(generatedInset, 1);
        }
      }
    });

    it(`${scenarios[4]} has a readable native link before registration`, async () => {
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-same-origin');
      const loaded = new Promise<void>((resolve) => {
        frame.addEventListener(
          'load',
          () => {
            resolve();
          },
          { once: true },
        );
      });
      frame.srcdoc = `<!doctype html><style>${tokensCss}${baseCss}</style>${markup}`;
      document.body.append(frame);
      try {
        await loaded;
        const doc = frame.contentDocument;
        if (!doc) throw new Error('Missing unregistered document');
        const anchor = anchorIn(doc, href);
        expect(doc.querySelector(tag)?.matches(':defined')).toBe(false);
        expect([...doc.links]).toContain(anchor);
        expect(anchor.textContent).toBe(name);
        expect(anchor.getBoundingClientRect().width).toBeGreaterThan(0);
        expect(doc.defaultView?.getComputedStyle(anchor).visibility).toBe('visible');
      } finally {
        frame.remove();
      }
    });

    it('switches modes when authored anchors are removed, restored, or lose href', async () => {
      const fixture = await mount(markup);
      if (menu) await page.getByRole('button', { name: 'Create' }).click();
      const anchor = anchorIn(fixture, href);
      const host = anchor.parentElement;
      if (!host) throw new Error('Missing authored anchor host');
      const links = [...host.querySelectorAll<HTMLAnchorElement>('a[href]')];
      const fallbackTitle = document.createElement('h3');
      fallbackTitle.slot = 'header';
      fallbackTitle.textContent = 'Generated';
      if (tag === 'ki-card') host.append(fallbackTitle);

      for (const link of links) link.remove();
      const generatedTarget =
        tag === 'ki-pagination'
          ? '?generated=3'
          : tag === 'ki-source'
            ? '/generated'
            : '#generated';
      const owner = surfaceOwner === tag ? host : fixture.querySelector(surfaceOwner);
      await expect
        .poll(() => owner?.shadowRoot?.querySelector(`a[href$="${generatedTarget}"]`))
        .toBeInstanceOf(HTMLAnchorElement);

      fallbackTitle.remove();
      host.append(...links);
      await expect
        .element(page.getByRole(menu ? 'menuitem' : 'link', { name, exact: true }))
        .toBeVisible();
      anchor.removeAttribute('href');
      await expect
        .poll(() =>
          page
            .getByRole(menu ? 'menuitem' : 'link', { name, exact: true })
            .elements()
            .includes(anchor),
        )
        .toBe(false);
      anchor.setAttribute('href', href);
      await expect
        .element(page.getByRole(menu ? 'menuitem' : 'link', { name, exact: true }))
        .toBeVisible();
    });

    it('shows a focus indicator in forced colors', async () => {
      await browserCommands.emulateForcedColors('active');
      try {
        const fixture = await mount(markup);
        await nextTab();
        const anchor = anchorIn(fixture, href);
        if (menu) {
          (page.getByRole('button', { name: 'Create' }).element() as HTMLButtonElement).focus();
          await userEvent.keyboard('{ArrowUp}');
          await expect.poll(() => document.activeElement).toBe(anchor);
        } else {
          anchor.focus();
        }
        expect(anchor.matches(':focus-visible')).toBe(true);
        const ring = () =>
          tag === 'ki-card'
            ? getComputedStyle(partIn(fixture, surfaceOwner, surfacePart))
            : getComputedStyle(anchor, tag === 'ki-source' ? '::after' : null);
        await expect.poll(() => ring().outlineStyle).toBe('solid');
        expect(Number.parseFloat(ring().outlineWidth)).toBeGreaterThan(0);
      } finally {
        await browserCommands.emulateForcedColors(null);
      }
    });
  });
}

it('S10 selects authored card body text and follows the link once on a plain click', async () => {
  const fixture = await mount(`
    <ki-card>
      <a slot="header" href="#authored-card-project">Project</a>
      <p>Read the project overview here.</p>
    </ki-card>`);
  const card = fixture.querySelector('ki-card');
  if (!card) throw new Error('Authored card did not render');
  const link = anchorIn(card, '#authored-card-project');
  const paragraph = page.getByText('Read the project overview here.', { exact: true }).element();
  const followed = vi.fn();
  link.addEventListener('click', followed);
  const startUrl = location.href;
  const range = document.createRange();
  range.selectNodeContents(paragraph);
  const line = range.getClientRects()[0];
  if (!line) throw new Error('Card body text did not render');
  const block = paragraph.getBoundingClientRect();
  const y = line.top - block.top + line.height / 2;
  const start = { x: line.left - block.left + 1, y };
  const end = { x: line.right - block.left - 1, y };
  const listeners = new AbortController();
  try {
    await userEvent.pointer([
      { target: paragraph, coords: start, keys: '[MouseLeft>]' },
      { target: paragraph, coords: end },
      { target: paragraph, coords: end, keys: '[/MouseLeft]' },
    ]);
    expect(document.getSelection()?.toString()).toContain('project overview');
    expect(followed).not.toHaveBeenCalled();
    expect(location.href).toBe(startUrl);

    document.getSelection()?.removeAllRanges();
    const cardClicks: (EventTarget | null)[] = [];
    const documentClicks: (EventTarget | null)[] = [];
    const navigations = vi.fn();
    const options = { signal: listeners.signal };
    card.addEventListener('click', (event) => cardClicks.push(event.target), options);
    document.addEventListener('click', (event) => documentClicks.push(event.target), options);
    window.addEventListener('hashchange', navigations, options);
    await page.elementLocator(paragraph).click({ position: start });
    await expect.poll(() => location.hash).toBe('#authored-card-project');
    await expect.poll(() => navigations.mock.calls.length).toBe(1);
    expect(followed).toHaveBeenCalledTimes(1);
    expect(cardClicks).toEqual([link]);
    expect(documentClicks).toEqual([link]);
  } finally {
    listeners.abort();
    document.getSelection()?.removeAllRanges();
    if (location.href !== startUrl) history.replaceState(history.state, '', startUrl);
  }
});

it('S13 matches the href card height and title typography with a heading in the authored link', async () => {
  const removeBase = loadOwnTheme(baseCss);
  try {
    const authored = await mount(`
      <ki-card>
        <a slot="header" href="#projects"><h3>Projects</h3></a>
        <p>See recent work.</p>
      </ki-card>`);
    const generated = await mount(`
      <ki-card href="#projects">
        <h3 slot="header">Projects</h3>
        <p>See recent work.</p>
      </ki-card>`);
    const heading = authored.querySelector('a > h3');
    const generatedTitle = partIn(generated, 'ki-card', 'trigger');
    if (!heading) throw new Error('Authored card heading did not render');
    const font = (element: Element) => {
      const style = getComputedStyle(element);
      return [style.fontFamily, style.fontSize, style.fontWeight, style.lineHeight];
    };
    expect(font(heading)).toEqual(font(generatedTitle));
    expect(partIn(authored, 'ki-card', 'card').getBoundingClientRect().height).toBeCloseTo(
      partIn(generated, 'ki-card', 'card').getBoundingClientRect().height,
      1,
    );
  } finally {
    removeBase();
  }
});

it('S15 exposes the authored step name and one following state in reading order', async () => {
  await mount(authoredStepper);
  await expect.element(page.getByRole('link', { name: 'Account', exact: true })).toBeVisible();
  const snapshot = await browserCommands.ariaSnapshotByRole('list', 'Setup');
  expect(snapshot).toMatch(/link "Account"[\s\S]*Completed[\s\S]*Review/u);
  expect(snapshot.match(/Completed/gu)).toHaveLength(1);
});

it('S15 activates a footer button without following the authored card link', async () => {
  const fixture = await mount(`
    <ki-card>
      <a slot="header" href="#project">Project</a>
      <p>Read the project overview here.</p>
      <button slot="footer" type="button">Bookmark</button>
    </ki-card>`);
  const card = partIn(fixture, 'ki-card', 'card');
  const button = page.getByRole('button', { name: 'Bookmark' }).element();
  const bookmark = vi.fn();
  const followed = vi.fn();
  button.addEventListener('click', bookmark);
  anchorIn(fixture, '#project').addEventListener('click', followed);
  const startUrl = location.href;
  const bounds = card.getBoundingClientRect();
  const target = button.getBoundingClientRect();
  try {
    await page.elementLocator(card).click({
      position: {
        x: target.left - bounds.left - card.clientLeft + target.width / 2,
        y: target.top - bounds.top - card.clientTop + target.height / 2,
      },
    });
    expect(bookmark).toHaveBeenCalledTimes(1);
    expect(followed).not.toHaveBeenCalled();
    expect(location.href).toBe(startUrl);
  } finally {
    if (location.href !== startUrl) history.replaceState(history.state, '', startUrl);
  }
});

it.each(cases.filter(({ tag }) => tag === 'ki-fab' || tag === 'ki-fab-menu-item'))(
  '$tag dips and releases while pressing its authored link',
  async ({ tag, markup, href }) => {
    const fixture = await mount(markup);
    if (tag === 'ki-fab-menu-item') await page.getByRole('button', { name: 'Create' }).click();
    const anchor = anchorIn(fixture, href);
    const surface = partIn(fixture, tag, 'icon').parentElement;
    if (!surface) throw new Error('Missing authored FAB surface');
    anchor.addEventListener(
      'click',
      (event) => {
        event.preventDefault();
      },
      { once: true },
    );
    await browserCommands.emulateReducedMotion('no-preference');
    try {
      const down = new Promise<void>((resolve) => {
        anchor.addEventListener(
          'pointerdown',
          () => {
            resolve();
          },
          { once: true },
        );
      });
      const release = userEvent.click(anchor, { delay: 500 });
      try {
        await Promise.race([down, release]);
        expect(getComputedStyle(surface).transform).toBe('matrix(0.98, 0, 0, 0.98, 0, 0)');
      } finally {
        await release;
      }
      expect(getComputedStyle(surface).transform).toBe('none');
    } finally {
      await browserCommands.emulateReducedMotion('reduce');
    }
  },
);

it('S14 keeps the compact disclosure operable with an authored step link', async () => {
  const fixture = await mount(`
    <ki-stepper label="Setup" style="inline-size: 16rem">
      <ki-step state="done"><a href="#account">Account</a></ki-step>
      <ki-step state="current">Review</ki-step>
    </ki-stepper>`);
  const summary = page.getByRole('button', { name: /Step 2 of 2/u });
  (summary.element() as HTMLButtonElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(summary).toHaveAttribute('aria-expanded', 'true');
  await nextTab();
  expect(document.activeElement).toBe(anchorIn(fixture, '#account'));
});

it('S23 reveals the authored source and moves focus to it from a citation', async () => {
  const fixture = await mount(`
    <p>Study evidence <ki-citation ref="study"></ki-citation></p>
    <ki-sources>
      <ki-source id="study"><a href="/study">Study</a></ki-source>
    </ki-sources>`);
  const marker = page.getByRole('link', { name: 'Source 1: Study' });
  await expect.element(marker).toBeVisible();
  const citation = marker.element() as HTMLElement;
  citation.focus();
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => document.activeElement).toBe(anchorIn(fixture, '/study'));
});
