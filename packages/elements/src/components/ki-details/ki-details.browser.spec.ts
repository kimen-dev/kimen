import { required } from '../../../browser-tests/display-structure';
import { settleAnimations } from '../../../browser-tests/modes';
import { expectCardSurface, expectFocusRing } from '../../../browser-tests/design-rules';
// @spec:085-ki-details
import tokensCss from '@kimen/tokens/css?raw';
import type { CDPSession } from '@vitest/browser-playwright';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cdp, commands, page, server, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
import { doubleClickText, expectNoTextSelection } from '../../../browser-tests/text-selection';
import { defineCustomElement } from '../../../dist/components/ki-details.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

const browserCommands = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
  verifyDetailsTextSearch: (
    kind: 'ordinary' | 'marked',
  ) => Promise<
    | { unsupported: string }
    | { match: string; initialOpen: string | null; initialHidden: string | null; evidence: string }
  >;
};

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  fixture.removeAttribute('style');
  await parkPointer();
});

afterAll(() => {
  styles.remove();
  fixture.remove();
});

async function mount(markup: string) {
  fixture.innerHTML = markup;
  const host = fixture.querySelector('ki-details');
  if (!host) throw new Error('Missing ki-details fixture');
  const native = () => host.shadowRoot?.querySelector('details') ?? null;
  await expect.poll(native).not.toBeNull();
  const panel = native();
  const summary = panel?.querySelector('summary');
  if (!panel || !summary) throw new Error('Missing native disclosure');
  return { host, panel, summary };
}

function toggles(host: HTMLElement): boolean[] {
  const states: boolean[] = [];
  host.addEventListener('ki-toggle', (event) => {
    states.push((event as CustomEvent<{ open: boolean }>).detail.open);
  });
  return states;
}

async function expectCollapsed(panel: HTMLDetailsElement, summary: HTMLElement): Promise<void> {
  // WebKit's Vitest visibility check walks light DOM ancestry and can miss
  // the closed shadow disclosure. Measure the space after the native summary.
  await expect.poll(() => panel.open).toBe(false);
  await expect
    .poll(() => {
      const border = Number.parseFloat(getComputedStyle(panel).borderBlockEndWidth);
      return panel.getBoundingClientRect().bottom - summary.getBoundingClientRect().bottom - border;
    })
    .toBeCloseTo(0, 0);
}

it('S1 shows and hides the answer and emits each resulting state once', async () => {
  const { host, panel, summary } = await mount(
    '<ki-details summary="Who can see my workspace?"><p>Only invited people.</p></ki-details>',
  );
  const states = toggles(host);
  const answer = page.getByText('Only invited people.');
  await expectCollapsed(panel, summary);

  await userEvent.click(summary);
  await expect.element(answer).toBeVisible();
  await expect.poll(() => states.slice()).toEqual([true]);
  expect(host.open).toBe(true);

  await userEvent.click(summary);
  await expectCollapsed(panel, summary);
  await expect.poll(() => states.slice()).toEqual([true, false]);
  expect(host.open).toBe(false);
});

it('S2 reflects open property writes without replaying a toggle', async () => {
  const { host, panel, summary } = await mount(
    '<ki-details open summary="Exports"><p>Download your data as CSV.</p></ki-details>',
  );
  const states = toggles(host);
  const answer = page.getByText('Download your data as CSV.');
  await expect.element(answer).toBeVisible();

  for (const open of [false, true]) {
    const nativeChange = new Promise<void>((resolve) => {
      panel.addEventListener(
        'toggle',
        () => {
          resolve();
        },
        { once: true },
      );
    });
    host.open = open;
    await nativeChange;
    await expect.poll(() => host.hasAttribute('open')).toBe(open);
    expect(panel.open).toBe(open);
    if (open) {
      await expect.element(answer).toBeVisible();
    } else {
      await expectCollapsed(panel, summary);
    }
  }
  await expect.element(answer).toBeVisible();
  expect(states).toEqual([]);
});

it('S3 keeps open content usable while the summary is disabled', async () => {
  const { host, panel, summary } = await mount(
    '<ki-details open disabled summary="Exports"><button tabindex="0">Download</button></ki-details>',
  );
  const states = toggles(host);
  await expect.poll(() => panel.open).toBe(true);
  summary.click();
  expect(panel.open).toBe(true);
  expect(summary.getAttribute('aria-disabled')).toBe('true');
  const download = page.getByRole('button', { name: 'Download' });
  await expect.element(download).toBeEnabled();
  await expect.element(download).toBeVisible();
  expect(states).toEqual([]);
});

it.each(['Enter', 'Space'])('S7 opens with %s and keeps keyboard focus', async (key) => {
  const { host, panel, summary } = await mount(
    '<button tabindex="0">Previous</button><ki-details summary="Exports"><p>Export instructions.</p></ki-details>',
  );
  expect(panel.firstElementChild).toBe(summary);
  const bodySlot = summary.nextElementSibling?.querySelector('slot');
  expect(bodySlot?.assignedElements()).toEqual([host.querySelector('p')]);
  fixture.querySelector('button')?.focus();
  await userEvent.keyboard('{Tab}');
  expect(host.shadowRoot?.activeElement).toBe(summary);
  await userEvent.keyboard(key === 'Space' ? ' ' : '{Enter}');

  await expect.poll(() => panel.open).toBe(true);
  await expect.poll(() => host.open).toBe(true);
  await expect.element(page.getByText('Export instructions.')).toBeVisible();
  expect(host.shadowRoot?.activeElement).toBe(summary);
});

it('S8 tabs past a disabled summary to visible focus', async () => {
  const { summary } = await mount(
    '<button tabindex="0">Previous</button><ki-details disabled summary="Unavailable"></ki-details>' +
      '<ki-details id="enabled" summary="Available"></ki-details>',
  );
  const enabledHost = fixture.querySelector('#enabled');
  const findSummary = () => enabledHost?.shadowRoot?.querySelector('summary') ?? null;
  await expect.poll(findSummary).not.toBeNull();
  const enabled = findSummary();
  if (!enabled) throw new Error('Missing the enabled summary');
  fixture.querySelector('button')?.focus();
  await userEvent.keyboard('{Tab}');

  expect(summary.tabIndex).toBe(-1);
  expect(enabledHost?.shadowRoot?.activeElement).toBe(enabled);
  expect(getComputedStyle(enabled).outlineStyle).toBe('solid');
  expect(Number.parseFloat(getComputedStyle(enabled).outlineWidth)).toBeGreaterThan(0);
});

const richDisclosure =
  '<ki-details id="rich" summary="Fallback label"><h2 slot="summary">Workspace settings</h2>' +
  '<p>Change who can join the workspace.</p></ki-details>';

it('S9 preserves the rich heading and exposes native expansion without a named icon', async () => {
  const { panel, summary } = await mount(richDisclosure);
  const heading = summary.querySelector('slot')?.assignedElements()[0];
  expect(heading?.localName).toBe('h2');
  expect(heading?.textContent).toBe('Workspace settings');
  expect(summary.querySelector('ki-icon')?.getAttribute('aria-hidden')).toBe('true');
  expect(summary.hasAttribute('aria-expanded')).toBe(false);
  expect(panel.open).toBe(false);
  await userEvent.click(summary);
  expect(panel.open).toBe(true);
  const snapshot = await browserCommands.ariaSnapshot('#rich');
  expect(snapshot).toContain('Workspace settings');
  expect(snapshot).not.toContain('Fallback label');
  await expectAccessible(fixture);
});

it('S9 reflects the native expanded state in Chromium’s accessibility tree', async (context) => {
  if (server.browser !== 'chromium') {
    markBrowserNotApplicable(context, 'chromium-ax-tree');
  }
  const { summary } = await mount(richDisclosure);
  const expectAxExpanded = async (expanded: boolean): Promise<void> => {
    const session: CDPSession = cdp();
    const { frameTree } = await session.send('Page.getFrameTree');
    const testerUrl = window.location.href.split('#')[0];
    const frameId = frameTree.childFrames?.find(({ frame }) => frame.url === testerUrl)?.frame.id;
    if (!frameId) throw new Error('Missing the browser test frame');

    const { nodes } = await session.send('Accessibility.getFullAXTree', { frameId });
    expect(
      nodes.some(
        (node) =>
          !node.ignored &&
          node.name?.value === 'Workspace settings' &&
          node.properties?.some(
            ({ name, value }) => name === 'expanded' && value.value === expanded,
          ),
      ),
    ).toBe(true);
  };

  await expectAxExpanded(false);
  await userEvent.click(summary);
  await expectAxExpanded(true);
});

it('S10 reflects a native reveal of the closed answer', async () => {
  const { host, panel, summary } = await mount(
    '<ki-details summary="Permissions"><p>Guests inherit workspace permissions.</p></ki-details>',
  );
  const states = toggles(host);
  const answer = panel.querySelector<HTMLSlotElement>('slot:not([name])')?.assignedElements()[0];
  expect(answer?.textContent).toBe('Guests inherit workspace permissions.');
  expect(answer?.closest('[hidden], [inert], [aria-hidden="true"]')).toBeNull();
  expect(panel.firstElementChild).toBe(summary);
  await expectCollapsed(panel, summary);

  // Exercise the native state change the browser uses to reveal a matching
  // ancestor. The separate search fixture verifies the native match.
  panel.open = true;
  await expect.poll(() => host.hasAttribute('open')).toBe(true);
  await expect.poll(() => states.slice()).toEqual([true]);
});

// The HTML ancestor revealing algorithm follows the flat tree through slots.
// https://html.spec.whatwg.org/multipage/interaction.html#ancestor-revealing-algorithm
it('S10 native fragment navigation reveals a slotted answer', async () => {
  fixture.innerHTML =
    '<a href="#native-find-target">Go to the answer</a>' +
    '<div id="slotted-disclosure"><p id="native-find-target">Slotted answer</p></div>';
  const owner = fixture.querySelector('#slotted-disclosure');
  if (!owner) throw new Error('Missing slotted disclosure probe');
  const shadow = owner.attachShadow({ mode: 'open' });
  shadow.innerHTML = '<details><summary>Permissions</summary><div><slot></slot></div></details>';
  const panel = shadow.querySelector('details');
  if (!panel) throw new Error('Missing native details probe');
  const initialUrl = window.location.href;
  try {
    expect(panel.open).toBe(false);
    await page.getByRole('link', { name: 'Go to the answer' }).click();
    await expect.poll(() => window.location.hash).toBe('#native-find-target');
    await expect.poll(() => panel.open).toBe(true);
    await expect.element(page.getByText('Slotted answer')).toBeVisible();
  } finally {
    window.history.replaceState(null, '', initialUrl);
  }
});

it('S10 reveals a closed native disclosure during fragment navigation', async () => {
  const { host, panel, summary } = await mount(
    '<a href="#details-find-target">Go to permissions</a>' +
      '<ki-details summary="Permissions"><p id="details-find-target">Guests inherit access.</p></ki-details>',
  );
  const initialUrl = window.location.href;
  try {
    const states = toggles(host);
    await expectCollapsed(panel, summary);
    await page.getByRole('link', { name: 'Go to permissions' }).click();
    await expect.poll(() => window.location.hash).toBe('#details-find-target');
    await expect.poll(() => panel.open).toBe(true);
    await expect.poll(() => host.hasAttribute('open')).toBe(true);
    await expect.poll(() => states).toEqual([true]);
    await expect.element(page.getByText('Guests inherit access.')).toBeVisible();
  } finally {
    window.history.replaceState(null, '', initialUrl);
  }
});

it.for([
  { kind: 'ordinary', hidden: null, beforematch: [] },
  { kind: 'marked', hidden: 'until-found', beforematch: [true] },
] as const)(
  'S10 reveals the matching $kind answer during native text search',
  async ({ kind, hidden, beforematch }) => {
    const result = await browserCommands.verifyDetailsTextSearch(kind);
    if ('unsupported' in result) throw new Error(result.unsupported);
    expect(result.initialOpen).toBeNull();
    expect(result.initialHidden).toBe(hidden);
    expect(result.match).toBe('Guests inherit workspace permissions');
    expect(JSON.parse(result.evidence)).toEqual({
      beforematch,
      toggles: [true],
      open: true,
      reflected: true,
    });
  },
);

it('S11 reads the surface, backdrop and hover color from theme tokens', async () => {
  const image = 'linear-gradient(rgb(255, 255, 255), rgb(220, 220, 220))';
  fixture.style.setProperty('--ki-details-bg-image', image);
  fixture.style.setProperty('--ki-details-backdrop-filter', 'blur(2px)');
  fixture.style.setProperty('--ki-details-summary-hover-bg', 'rgb(200, 210, 220)');
  const { panel, summary } = await mount('<ki-details summary="Permissions"></ki-details>');
  expect(getComputedStyle(panel).backgroundImage).toBe(image);
  expect(getComputedStyle(panel).backdropFilter).toBe('blur(2px)');
  if (matchMedia('(hover: hover)').matches) {
    await userEvent.hover(summary);
    await expect.poll(() => getComputedStyle(summary).backgroundColor).toBe('rgb(200, 210, 220)');
  }
});

it('S12 places the chevron at inline end in RTL', async () => {
  fixture.dir = 'rtl';
  const { summary } = await mount('<ki-details><span slot="summary">Workspace</span></ki-details>');
  const label = summary.querySelector('slot')?.assignedElements()[0];
  const chevron = summary.querySelector('ki-icon');
  if (!label || !chevron) throw new Error('Missing summary text or chevron');
  expect(chevron.getBoundingClientRect().right).toBeLessThan(label.getBoundingClientRect().left);
});

it('S13 rotates the chevron without a transition under reduced motion', async () => {
  await browserCommands.emulateReducedMotion('no-preference');
  try {
    const { summary } = await mount('<ki-details summary="Permissions"></ki-details>');
    const chevron = summary.querySelector('ki-icon');
    if (!chevron) throw new Error('Missing decorative chevron');
    expect(Number.parseFloat(getComputedStyle(chevron).transitionDuration)).toBeGreaterThan(0);

    await browserCommands.emulateReducedMotion('reduce');
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    await userEvent.click(summary);
    expect(getComputedStyle(chevron).transitionDuration).toBe('0s');
    expect(getComputedStyle(chevron).rotate).toBe('180deg');
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it.each(['text', 'chevron'])(
  'S17 double-clicking the summary %s leaves the disclosure closed without selecting text',
  async (target) => {
    const { host, panel, summary } = await mount(
      '<ki-details summary="Workspace permissions">Invite members.</ki-details>',
    );
    if (target === 'text') {
      await doubleClickText(page.getByText('Workspace permissions', { exact: true }).element());
    } else {
      const chevron = summary.querySelector('.chevron');
      if (!chevron) throw new Error('Missing summary chevron');
      await userEvent.dblClick(chevron);
    }
    await expectCollapsed(panel, summary);
    await expect.poll(() => host.open).toBe(false);
    expectNoTextSelection(host);
  },
);

it('S19 leaves token- and density-controlled space below the hovered summary', async () => {
  const { host, summary } = await mount(
    '<ki-details open summary="Workspace permissions"><div>Invite members.</div></ki-details>',
  );
  const answer = page.getByText('Invite members.', { exact: true }).element();
  const gap = () => answer.getBoundingClientRect().top - summary.getBoundingClientRect().bottom;

  await browserCommands.emulateReducedMotion('reduce');
  try {
    await userEvent.hover(summary);
    expect(summary.matches(':hover')).toBe(true);
    expect(gap()).toBeCloseTo(4);
    host.style.setProperty('--ki-details-body-padding-block-start', '16px');
    host.style.setProperty('--ki-density-space-scale', '0.5');
    expect(gap()).toBeCloseTo(8);
  } finally {
    host.style.removeProperty('--ki-details-body-padding-block-start');
    host.style.removeProperty('--ki-density-space-scale');
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S20 sizes an unstyled slotted heading like plain summary text', async () => {
  const heading = await mount(
    '<ki-details open><h2 slot="summary">Workspace</h2><h2>Permissions</h2></ki-details>',
  );
  const title = heading.host.querySelector<HTMLHeadingElement>('h2[slot="summary"]');
  const bodyTitle = heading.host.querySelector('h2:not([slot])');
  if (!title || !bodyTitle) throw new Error('Missing slotted heading');
  expect(Number.parseFloat(getComputedStyle(bodyTitle).marginBlockStart)).toBeGreaterThan(0);
  const height = () => heading.summary.getBoundingClientRect().height;
  const defaultHeight = height();
  title.style.fontSize = '40px';
  expect(getComputedStyle(title).fontSize).toBe('40px');

  const plain = await mount('<ki-details summary="Workspace"></ki-details>');
  expect(defaultHeight).toBeCloseTo(plain.summary.getBoundingClientRect().height);
});

it('S22 uses the onmars card surface', async () => {
  const { host } = await mount(
    '<ki-details summary="Workspace settings" open>Invitations</ki-details>',
  );
  await expect.poll(() => host.shadowRoot?.querySelector('details')).toBeTruthy();
  expectCardSurface(required(host.shadowRoot?.querySelector('details')));
});

it('S23 styles and rings the standalone disclosure summary', async () => {
  const { summary } = await mount(
    '<ki-details summary="Workspace settings">Invitations</ki-details>',
  );
  await userEvent.tab();
  expect(getComputedStyle(summary).borderTopWidth).toBe('0px');
  expect(getComputedStyle(summary).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  await settleAnimations();
  expectFocusRing(summary, { inset: true });
});
