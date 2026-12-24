import { expectFocusRing, expectCardSurface } from '../../../browser-tests/design-rules';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:129-ki-tool-call
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { doubleClickText, expectNoTextSelection } from '../../../browser-tests/text-selection';
import { commands, page, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import {
  contrast,
  parseColor,
  SCHEMES,
  surfaceOf,
  themeDocument,
} from '../../../browser-tests/modes';
import { settleFrames } from '../../../browser-tests/visual/fixtures';
import { defineCustomElement as defineCodeBlock } from '../../../dist/components/ki-code-block.js';
import { defineCustomElement } from '../../../dist/components/ki-tool-call.js';
import { expectFocused } from '../../../browser-tests/release-focus';

const fixture = document.createElement('main');
const styles = document.createElement('style');
const browser = commands as unknown as {
  accessibilityTree: () => Promise<{ name: string; focusable: boolean }[] | null>;
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
};

beforeAll(() => {
  defineCustomElement();
  defineCodeBlock();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  await browser.emulateForcedColors(null);
  await browser.emulateReducedMotion(null);
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function part(root: HTMLElement, name: string): HTMLElement {
  const element = root.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (!element) throw new Error(`Missing ${name} part`);
  return element;
}

type ToolCall = HTMLElement & { open?: boolean; status: string };

function tool(): ToolCall {
  const host = fixture.querySelector('ki-tool-call');
  if (!host) throw new Error('Missing ToolCall');
  return host as ToolCall;
}

async function mount(attributes: string, content = '') {
  fixture.innerHTML = `<ki-tool-call ${attributes}>${content}</ki-tool-call>`;
  const host = tool();
  await expect
    .poll(() => host.shadowRoot?.querySelector('details'))
    .toBeInstanceOf(HTMLDetailsElement);
  return host;
}

const disclosureSelector = 'ki-tool-call details';
const summary = () => part(tool(), 'summary');
const badge = () => part(tool(), 'status');
const disclosure = () => part(tool(), 'disclosure') as HTMLDetailsElement;

// Vitest's WebKit matcher exempts summary itself from the closed-details
// check. Its visible descendants still need a native visibility witness.
function hasVisibleBox(element: Element | null | undefined): boolean {
  if (!element?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0;
}

function statusHasVisibleBox(): boolean {
  return hasVisibleBox(badge().shadowRoot?.querySelector('[part~="badge"]'));
}

it('S1 opens a completed call and reveals labeled CodeBlock payloads', async () => {
  await mount(
    'name="search_docs" title="Search docs" status="done" duration="1200"',
    '<ki-code-block slot="input" language="json" filename="search-input.json" copyable="false">{"query": "Forms"}</ki-code-block>' +
      '<ki-code-block slot="output" language="json" filename="search-output.json" copyable="false">["Field help"]</ki-code-block>',
  );

  const summaryName = 'Search docs search_docs Done · 1.2 sec';
  await expect.element(summary()).toHaveTextContent(summaryName);
  const title = page.getByText('Search docs', { exact: true }).element();
  await expect.poll(() => hasVisibleBox(title)).toBe(true);
  await expect.element(part(tool(), 'name')).toHaveTextContent('search_docs');
  await expect.element(badge()).toHaveTextContent('Done · 1.2 sec');
  const tree = await browser.accessibilityTree();
  if (tree !== null) {
    expect(tree).toContainEqual(expect.objectContaining({ name: summaryName, focusable: true }));
  }
  expect(disclosure().open).toBe(false);
  const collapsed = await browser.ariaSnapshot(disclosureSelector);
  expect(collapsed).not.toContain('Forms');
  expect(collapsed).not.toContain('Field help');

  await userEvent.click(summary());

  await expect.poll(() => disclosure().open).toBe(true);
  await expect.element(page.getByText('Input', { exact: true })).toBeVisible();
  await expect.element(page.getByText('Output', { exact: true })).toBeVisible();
  await expect.element(page.getByText('{"query": "Forms"}', { exact: true })).toBeVisible();
  await expect.element(page.getByText('["Field help"]', { exact: true })).toBeVisible();
  const expanded = await browser.ariaSnapshot(disclosureSelector);
  expect(expanded).toContain('Forms');
  expect(expanded).toContain('Field help');
  await expectAccessible(fixture);
});

it('S2 opens a failed call by default and displays its error', async () => {
  await mount('name="deploy_preview" status="failed"', '<p slot="error">Build interrupted</p>');
  expect(disclosure().open).toBe(true);
  await expect.element(page.getByText('Build interrupted')).toBeVisible();
});

it('S3 preserves an explicit collapsed choice and permits later programmatic expansion', async () => {
  const host = await mount('name="deploy_preview" status="running" open="false"');

  host.status = 'failed';

  await expect.element(badge()).toHaveTextContent('Failed');
  expect(disclosure().open).toBe(false);
  host.open = true;
  await expect.poll(() => disclosure().open).toBe(true);
  host.open = false;
  await expect.poll(() => disclosure().open).toBe(false);
  host.removeAttribute('open');
  await expect.poll(() => disclosure().open).toBe(true);
});

it.each(['Space', 'Enter'])(
  'S4 toggles the native summary with %s and keeps focus',
  async (key) => {
    const host = await mount('name="search_docs"');
    const before = document.createElement('button');
    before.textContent = 'Previous';
    before.tabIndex = 0;
    fixture.prepend(before);
    before.focus();

    await userEvent.tab();
    await expect.poll(() => host.shadowRoot?.activeElement).toBe(part(host, 'summary'));
    await userEvent.keyboard(key === 'Space' ? ' ' : '{Enter}');
    await expect.poll(() => disclosure().open && host.open === true).toBe(true);
    expect(host.shadowRoot?.activeElement).toBe(part(host, 'summary'));

    await userEvent.keyboard(key === 'Space' ? ' ' : '{Enter}');
    await expect.poll(() => !disclosure().open && host.open === false).toBe(true);
    expect(host.shadowRoot?.activeElement).toBe(part(host, 'summary'));
  },
);

it('S5 exposes the expanded call and its status without a separate spinner announcement', async () => {
  const host = await mount(
    'name="run_tests" status="running" open',
    '<span slot="input">suite.ts</span>',
  );
  await expect.element(page.getByText('suite.ts', { exact: true })).toBeVisible();
  const tree = await browser.ariaSnapshot(disclosureSelector);

  // Playwright serializes native details as a group without its expanded state.
  expect(disclosure().open).toBe(true);
  expect(tree).toContain('run_tests');
  expect(tree).toContain('Running');
  expect(tree).toContain('suite.ts');
  expect(tree).not.toMatch(/^\s*- status\b/mu);
  const spinner = host.shadowRoot?.querySelector('ki-spinner');
  expect(spinner?.getAttribute('aria-hidden')).toBe('true');
  expect(spinner?.label).toBe('');
});

it('S6 publishes one transition to a conversation-owned log', async () => {
  fixture.innerHTML =
    '<div role="log" aria-label="Tool updates"></div><ki-tool-call name="run_tests" status="running"></ki-tool-call>';
  const host = tool();
  const log = fixture.querySelector('[role="log"]');
  if (!log) throw new Error('Missing conversation log');
  const record = (event: Event): void => {
    const { name, label } = (event as CustomEvent<{ name: string; label: string }>).detail;
    const entry = document.createElement('p');
    entry.textContent = [name, label].join(': ');
    log.append(entry);
  };
  fixture.addEventListener('ki-tool-status-change', record);
  try {
    await expect
      .poll(() => host.shadowRoot?.querySelector('[part="status"]')?.textContent)
      .toBe('Running');
    await expect.poll(statusHasVisibleBox).toBe(true);
    expect(log.children).toHaveLength(0);

    host.status = 'done';
    await expect.element(page.getByText('run_tests: Done', { exact: true })).toBeVisible();
    host.status = 'done';
    await settleFrames(2);

    expect(log.children).toHaveLength(1);
    await expect.element(badge()).toHaveTextContent('Done');
    expect(disclosure().open).toBe(false);
    expect(await browser.ariaSnapshot(disclosureSelector)).toContain('Done');
    expect(host.shadowRoot?.querySelector('[role="log"], [aria-live]')).toBeNull();
  } finally {
    fixture.removeEventListener('ki-tool-status-change', record);
  }
});

it('S7 requests a retry once and leaves the status under caller control', async () => {
  const host = await mount('name="deploy_preview" status="failed" retryable');
  const requests: unknown[] = [];
  host.addEventListener('ki-tool-retry', (event) => {
    requests.push((event as CustomEvent).detail);
  });

  await page.getByRole('button', { name: 'Retry' }).click();

  expect(requests).toEqual([{ name: 'deploy_preview' }]);
  expect(host.status).toBe('failed');
  await expect.element(badge()).toHaveTextContent('Failed');
});

it('S8 repaints the disclosure and its CodeBlock from token overrides', async () => {
  const host = await mount(
    'name="search_docs" status="done"',
    '<ki-code-block slot="output" copyable="false">Result</ki-code-block>',
  );
  host.style.setProperty('--ki-tool-call-bg', 'rgb(220, 230, 240)');
  host.style.setProperty('--ki-tool-call-code-bg', 'rgb(230, 240, 250)');
  await userEvent.click(summary());
  const block = host.querySelector('ki-code-block');
  if (!block) throw new Error('Missing output CodeBlock');
  await expect.poll(() => block.shadowRoot?.querySelector('figure')).not.toBeNull();
  expect(getComputedStyle(disclosure()).backgroundColor).toBe('rgb(220, 230, 240)');
  expect(getComputedStyle(part(block, 'figure')).backgroundColor).toBe('rgb(230, 240, 250)');
});

it('S9 keeps the status and keyboard focus visible in forced colors', async (context) => {
  const host = await mount('name="run_tests" status="running"');
  await browser.emulateForcedColors('active');
  const canvas = document.createElement('span');
  const witnessColor = 'rgb(1, 2, 3)';
  canvas.style.backgroundColor = witnessColor;
  fixture.append(canvas);
  await settleFrames(2);
  const paletteApplied = () =>
    matchMedia('(forced-colors: active)').matches &&
    getComputedStyle(canvas).backgroundColor !== witnessColor;
  if (!paletteApplied() && !navigator.userAgent.includes('Chrome/')) {
    markBrowserNotApplicable(context, 'forced-palette');
  }
  await expect.poll(paletteApplied).toBe(true);

  const control = part(host, 'summary');
  const before = document.createElement('button');
  before.textContent = 'Previous';
  before.tabIndex = 0;
  fixture.prepend(before);
  before.focus();
  await userEvent.tab();
  await expect.poll(() => host.shadowRoot?.activeElement).toBe(control);
  const focus = getComputedStyle(control);
  expect(focus.outlineStyle).toBe('solid');
  expect(Number.parseFloat(focus.outlineWidth)).toBeGreaterThan(0);
  expect(focus.outlineColor).not.toBe(getComputedStyle(canvas).backgroundColor);
  await expect.poll(statusHasVisibleBox).toBe(true);
  await expect.element(badge()).toHaveTextContent('Running');
});

it.each(['disclosure', 'passive'])(
  'S10 keeps Running visible and stops the activity animation in the %s row',
  async (mode) => {
    fixture.innerHTML = `<ki-tool-call name="run_tests" status="running" ${mode === 'passive' ? 'passive' : ''}></ki-tool-call>`;
    const host = tool();
    await expect.poll(statusHasVisibleBox).toBe(true);
    await expect.element(badge()).toHaveTextContent('Running');
    expect(host.shadowRoot?.querySelector('details') !== null).toBe(mode === 'disclosure');
    await browser.emulateReducedMotion('no-preference');
    const spinner = host.shadowRoot?.querySelector('ki-spinner');
    if (!spinner) throw new Error('Missing decorative spinner');
    const ring = () => spinner.shadowRoot?.querySelector('[part="ring"]');
    await expect.poll(() => ring()?.getAnimations().length).toBe(1);

    await browser.emulateReducedMotion('reduce');

    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    await expect.poll(() => ring()?.getAnimations().length).toBe(0);
    await expect.poll(() => hasVisibleBox(ring())).toBe(true);
    await expect.poll(statusHasVisibleBox).toBe(true);
    await expect.element(badge()).toHaveTextContent('Running');
  },
);

it.each(['disclosure', 'passive'])(
  'S11 mirrors the identity and status in the %s row',
  async (mode) => {
    fixture.innerHTML = `<ki-tool-call name="search_docs" status="done" ${mode === 'passive' ? 'passive' : ''}></ki-tool-call>`;
    const host = tool();
    await expect.poll(statusHasVisibleBox).toBe(true);
    await expect.element(badge()).toHaveTextContent('Done');
    expect(host.shadowRoot?.querySelector('details') !== null).toBe(mode === 'disclosure');
    const identity = part(host, 'name');
    const status = part(host, 'status');
    expect(identity.getBoundingClientRect().right).toBeLessThanOrEqual(
      status.getBoundingClientRect().left + 0.5,
    );

    fixture.dir = 'rtl';

    expect(getComputedStyle(summary()).direction).toBe('rtl');
    expect(identity.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      status.getBoundingClientRect().right - 0.5,
    );
    await expect.poll(statusHasVisibleBox).toBe(true);
  },
);

it('S13 displays the approval badge without a duration', async () => {
  const host = await mount('name="publish_preview" status="approval" duration="3000"');
  expect(part(host, 'status').getAttribute('tone')).toBe('warning');
  await expect.element(badge()).toHaveTextContent('Needs approval');
  await expect.element(summary()).toHaveTextContent('publish_preview Needs approval');
});

it('S14 opens an automatic disclosure when the status becomes Failed', async () => {
  const host = await mount(
    'name="deploy_preview" status="running"',
    '<p slot="error">Build interrupted</p>',
  );
  expect(disclosure().open).toBe(false);

  host.status = 'failed';

  await expect.element(page.getByText('Build interrupted')).toBeVisible();
  expect(disclosure().open).toBe(true);
});

it('S15 double-clicking the tool summary leaves it closed without selecting text', async () => {
  const host = await mount('name="search_docs" title="Search docs" status="done" open="false"');
  await doubleClickText(page.getByText('Search docs', { exact: true }).element());
  expect(disclosure().open).toBe(false);
  await expect.poll(() => host.open).toBe(false);
  expectNoTextSelection(host);
});

it('S16 reports one composed notification for each reader choice', async () => {
  const host = await mount('name="search_docs"', '<p slot="output">Matches</p>');
  const received: { open: boolean; composed: boolean; bubbles: boolean }[] = [];
  const listener = (event: Event) => {
    const { detail, bubbles, composed } = event as CustomEvent<{ open: boolean }>;
    received.push({ open: detail.open, bubbles, composed });
  };
  fixture.addEventListener('ki-tool-toggle', listener);
  try {
    summary().focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => host.open).toBe(true);
    await userEvent.click(summary());
    await expect.poll(() => host.open).toBe(false);
    expect(received).toEqual([
      { open: true, composed: true, bubbles: true },
      { open: false, composed: true, bubbles: true },
    ]);
  } finally {
    fixture.removeEventListener('ki-tool-toggle', listener);
  }
});

it('S16 lets the host cancel a summary click during bubbling', async () => {
  const host = await mount('name="search_docs"', '<p slot="output">Matches</p>');
  const received: boolean[] = [];
  host.addEventListener('ki-tool-toggle', (event) => {
    received.push((event as CustomEvent<{ open: boolean }>).detail.open);
  });
  host.addEventListener(
    'click',
    (event) => {
      event.preventDefault();
    },
    { once: true },
  );

  await userEvent.click(summary());
  await settleFrames(2);
  expect(disclosure().open).toBe(false);
  expect(host.open).toBeUndefined();
  expect(received).toEqual([]);

  await userEvent.click(summary());
  await expect.poll(() => received).toEqual([true]);
  expect(host.open).toBe(true);
});

it('S16 S17 applies automatic failure expansion after the host cancels a summary click', async () => {
  const host = await mount(
    'name="search_docs" status="running"',
    '<p slot="error">Unavailable</p>',
  );
  const received: boolean[] = [];
  host.addEventListener('ki-tool-toggle', (event) => {
    received.push((event as CustomEvent<{ open: boolean }>).detail.open);
  });
  host.addEventListener(
    'click',
    (event) => {
      host.status = 'failed';
      event.preventDefault();
    },
    { once: true },
  );

  await userEvent.click(summary());
  await expect.element(page.getByText('Unavailable')).toBeVisible();
  expect(host.open).toBeUndefined();
  expect(received).toEqual([]);
});

it('S16 reports both activations before the native toggle task can run', async () => {
  const host = await mount('name="search_docs"', '<p slot="output">Matches</p>');
  const received: boolean[] = [];
  host.addEventListener('ki-tool-toggle', (event) => {
    received.push((event as CustomEvent<{ open: boolean }>).detail.open);
  });

  const control = summary();
  control.click();
  const opened = disclosure().open;
  control.click();
  expect(opened).toBe(true);
  expect(disclosure().open).toBe(false);
  await expect.poll(() => received).toEqual([true, false]);
  expect(host.open).toBe(false);
  await settleFrames(2);
  expect(received).toEqual([true, false]);
});

it('S16 applies the choice when the native disclosure has already opened independently', async () => {
  const host = await mount('name="search_docs" open="false"', '<p slot="output">Matches</p>');
  const received: boolean[] = [];
  host.addEventListener('ki-tool-toggle', (event) => {
    received.push((event as CustomEvent<{ open: boolean }>).detail.open);
  });

  disclosure().open = true;
  summary().click();

  expect(disclosure().open).toBe(false);
  expect(host.open).toBe(false);
  await expect.poll(() => received).toEqual([false]);
});

it.each(['during', 'after'] as const)(
  'S16 S17 preserves a reader opening a call when failure arrives %s click dispatch',
  async (timing) => {
    const host = await mount(
      'name="search_docs" status="running"',
      '<p slot="output">Matches</p><p slot="error">Unavailable</p>',
    );
    const received: boolean[] = [];
    host.addEventListener('ki-tool-toggle', (event) => {
      received.push((event as CustomEvent<{ open: boolean }>).detail.open);
    });
    const fail = () => {
      host.status = 'failed';
    };

    if (timing === 'during') host.addEventListener('click', fail, { once: true });
    summary().click();
    if (timing === 'after') fail();
    await expect.element(page.getByText('Unavailable')).toBeVisible();
    await expect.poll(() => received).toEqual([true]);
    expect(host.open).toBe(true);

    host.status = 'done';
    await expect.element(badge()).toHaveTextContent('Done');
    expect(disclosure().open).toBe(true);
    expect(received).toEqual([true]);
  },
);

it('S16 S17 keeps a later host override while reporting the preceding reader choice', async () => {
  const host = await mount('name="search_docs"', '<p slot="output">Matches</p>');
  const received: boolean[] = [];
  host.addEventListener('ki-tool-toggle', (event) => {
    received.push((event as CustomEvent<{ open: boolean }>).detail.open);
  });

  summary().click();
  host.open = false;

  await expect.poll(() => received).toEqual([true]);
  expect(host.open).toBe(false);
  expect(disclosure().open).toBe(false);
});

it('S17 keeps initial, automatic and programmatic expansion silent', async () => {
  const received: Event[] = [];
  const listener = (event: Event) => received.push(event);
  fixture.addEventListener('ki-tool-toggle', listener);
  try {
    const host = await mount(
      'name="search_docs" status="failed"',
      '<p slot="error">Unavailable</p>',
    );
    await expect.poll(() => disclosure().open).toBe(true);
    await settleFrames(2);
    host.status = 'running';
    await expect.poll(() => disclosure().open).toBe(false);
    await settleFrames(2);
    host.status = 'failed';
    await expect.poll(() => disclosure().open).toBe(true);
    await settleFrames(2);
    host.open = false;
    await expect.poll(() => disclosure().open).toBe(false);
    await settleFrames(2);
    expect(received).toEqual([]);
  } finally {
    fixture.removeEventListener('ki-tool-toggle', listener);
  }
});

it('S18 skips the passive row in tab order and keeps focus as the disclosure comes and goes', async () => {
  // Explicit stops keep fixture buttons in macOS WebKit’s Tab order.
  fixture.innerHTML =
    '<button tabindex="0">Previous</button>' +
    '<ki-tool-call name="search_docs" status="done" passive></ki-tool-call>' +
    '<button tabindex="0">Next</button>';
  const host = tool();
  const next = page.getByRole('button', { name: 'Next' });
  await expect.element(page.getByText('Done', { exact: true })).toBeVisible();
  expect(host.shadowRoot?.querySelector('details, summary, .chevron')).toBeNull();
  page.getByRole('button', { name: 'Previous' }).element().focus();
  await userEvent.tab();
  await expectFocused(next);
  await expectAccessible(fixture);

  const output = document.createElement('p');
  output.slot = 'output';
  output.textContent = 'Late matches';
  host.append(output);
  await expect
    .poll(() => host.shadowRoot?.querySelector('details'))
    .toBeInstanceOf(HTMLDetailsElement);
  summary().focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(page.getByText('Late matches')).toBeVisible();

  output.remove();
  await expect.poll(() => host.shadowRoot?.querySelector('details, summary, .chevron')).toBeNull();
  expect(host.shadowRoot?.activeElement).toBe(summary());
  expect(summary().tabIndex).toBe(-1);

  host.append(output);
  await expect.element(page.getByText('Late matches')).toBeVisible();
  await expect.poll(() => host.shadowRoot?.activeElement).toBe(summary());
  expect(summary().localName).toBe('summary');

  output.remove();
  await expect.poll(() => host.shadowRoot?.querySelector('details, summary, .chevron')).toBeNull();
  await userEvent.tab();
  await expectFocused(next);
});

it.each([true, false])(
  'S18 reconciles output added while the call is detached (passive=%s)',
  async (passive) => {
    fixture.innerHTML = `<ki-tool-call name="search_docs" status="done" open ${passive ? 'passive' : ''}></ki-tool-call>`;
    const host = tool();
    await expect.element(page.getByText('Done', { exact: true })).toBeVisible();
    const slot = host.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="output"]');
    if (!slot) throw new Error('Missing output slot');

    host.remove();
    const output = document.createElement('p');
    output.slot = 'output';
    output.textContent = 'Output added while detached';
    host.append(output);
    await expect.poll(() => slot.assignedElements()).toEqual([output]);
    await settleFrames(2);
    fixture.append(host);

    await expect.poll(() => host.shadowRoot?.querySelector('details')?.open).toBe(true);
    await expect.element(page.getByText('Output added while detached')).toBeVisible();
  },
);

it('S19 discloses a slotted error only when a passive call fails', async () => {
  fixture.innerHTML =
    '<ki-tool-call name="search_docs" status="running" passive><p slot="error">Unavailable</p></ki-tool-call>';
  const host = tool();
  await expect.element(page.getByText('Running', { exact: true })).toBeVisible();
  await settleFrames(2);
  expect(host.shadowRoot?.querySelector('details')).toBeNull();
  host.status = 'failed';
  await expect.poll(() => host.shadowRoot?.querySelector('details')?.open).toBe(true);
  await expect.element(page.getByText('Unavailable')).toBeVisible();
});

// The lines a text occupies, from the boxes of its rendered text runs.
function textLines(element: Element): number {
  const range = document.createRange();
  range.selectNodeContents(element);
  return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
}

it.each([
  ['interactive', 'title="Run tests" name="run_tests"'],
  ['passive', 'title="Run tests" name="run_tests" passive'],
  ['interactive with a short name', 'name="ls"'],
  ['passive with a short name', 'name="ls" passive'],
])('S21 keeps the %s status on one line when the row fits its content', async (_kind, identity) => {
  fixture.innerHTML = `<div style="display: inline-block; inline-size: fit-content"><ki-tool-call ${identity} status="done" duration="300"></ki-tool-call></div>`;
  await expect
    .poll(() => tool().shadowRoot?.querySelector('[part~="status"]')?.textContent)
    .toBe('Done · 300 ms');
  await settleFrames(2);
  expect(textLines(part(tool(), 'status'))).toBe(1);
});

it('S21 leaves the identity its share of a narrow row', async () => {
  fixture.innerHTML =
    '<div style="inline-size: 15rem"><ki-tool-call title="Run tests" name="run_tests" status="done" duration="300" passive></ki-tool-call></div>';
  await expect
    .poll(() => tool().shadowRoot?.querySelector('[part~="status"]')?.textContent)
    .toBe('Done · 300 ms');
  await settleFrames(2);
  const root = tool().shadowRoot;
  const identity = root?.querySelector<HTMLElement>('.identity');
  const fontSize = Number.parseFloat(getComputedStyle(identity ?? document.body).fontSize);
  // The one-line status keeps its width; the identity keeps the rest of the row.
  expect(identity?.getBoundingClientRect().width ?? 0).toBeGreaterThanOrEqual(3 * fontSize);
  expect(textLines(part(tool(), 'status'))).toBe(1);
});

it('S20 mounts an already failed passive call with Retry as its only action', async () => {
  const host = await mount('name="search_docs" status="failed" passive retryable');
  await expect.element(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  expect(disclosure().open).toBe(true);
  await expect.element(part(host, 'input')).not.toBeVisible();
  await expect.element(part(host, 'output')).not.toBeVisible();
  await expect.element(part(host, 'error')).not.toBeVisible();
});

it('S20 opens a static row when failure makes Retry its only action', async () => {
  fixture.innerHTML =
    '<ki-tool-call name="search_docs" status="running" passive retryable></ki-tool-call>';
  const host = tool();
  const retried = vi.fn();
  const toggled = vi.fn();
  host.addEventListener('ki-tool-retry', retried);
  host.addEventListener('ki-tool-toggle', toggled);
  const retry = page.getByRole('button', { name: 'Retry' });
  await expect.element(page.getByText('Running', { exact: true })).toBeVisible();
  expect(host.shadowRoot?.querySelector('details')).toBeNull();
  await expect.element(retry).not.toBeInTheDocument();

  host.status = 'failed';

  await expect.element(retry).toBeVisible();
  expect(disclosure().open).toBe(true);
  await expect.element(part(host, 'input')).not.toBeVisible();
  await expect.element(part(host, 'output')).not.toBeVisible();
  await expect.element(part(host, 'error')).not.toBeVisible();
  expect(toggled).not.toHaveBeenCalled();

  await retry.click();

  expect(retried).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ detail: { name: 'search_docs' } }),
  );
  expect(toggled).not.toHaveBeenCalled();
});

it('S3 S4 removes the authored body action from keyboard traversal on collapse', async () => {
  const host = await mount(
    'name="deploy_preview" status="failed" open',
    '<button slot="error" type="button">Inspect error</button>',
  );
  const errorAction = page.getByRole('button', { name: 'Inspect error' });
  await expect.element(errorAction).toBeVisible();
  const authoredAction = errorAction.element();

  part(host, 'summary').focus();
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => disclosure().open).toBe(false);
  await expect.element(authoredAction).not.toBeVisible();
  await userEvent.tab();
  expect(document.activeElement).not.toBe(host.querySelector('button[slot="error"]'));
});

it('paints the interactive summary as a row inside the onmars card', async () => {
  const host = await mount('name="search_docs" title="Search docs" status="done" duration="1200"');
  const control = summary();
  expectCardSurface(part(host, 'disclosure'));
  expect(getComputedStyle(control).borderTopWidth).toBe('0px');
  expect(getComputedStyle(control).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(getComputedStyle(control).listStyleType).toBe('none');
  await userEvent.keyboard('{Tab}');
  control.focus();
  expectFocusRing(control, { inset: true });
});

it('draws Retry as a bordered button', async () => {
  const call = document.createElement('ki-tool-call');
  call.name = 'search_docs';
  call.status = 'failed';
  call.retryable = true;
  fixture.append(call);
  await expect.element(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  const paint = getComputedStyle(part(call, 'retry'));
  expect(paint.borderTopWidth).toBe('1px');
  expect(paint.borderTopColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(paint.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
});

it('writes the rounded duration in the language of the page', async () => {
  const call = document.createElement('ki-tool-call');
  call.name = 'search_docs';
  call.status = 'done';
  call.duration = 1234;
  fixture.lang = 'es';
  fixture.append(call);
  await expect.poll(() => part(call, 'status').textContent).toMatch(/1,2\ss/u);
  fixture.removeAttribute('lang');
});

it.each(SCHEMES)(
  'S22: Retry has a contrasting edge on its Material 3 card in %s',
  async (scheme) => {
    const material3 = document.createElement('style');
    material3.textContent = material3Css;
    document.head.append(material3);
    themeDocument('material3', scheme);
    try {
      await mount('name="search" status="failed" retryable');
      await expect.poll(() => tool().shadowRoot?.querySelector('[part="retry"]')).not.toBeNull();
      const style = getComputedStyle(part(tool(), 'retry'));
      expect(Number.parseFloat(style.borderBlockStartWidth)).toBeGreaterThan(0);
      const edge = parseColor(style.borderBlockStartColor);
      expect(edge.a).toBe(1);
      expect(contrast(edge, surfaceOf(disclosure()))).toBeGreaterThanOrEqual(3);
    } finally {
      material3.remove();
      document.documentElement.removeAttribute('data-ki-theme');
      document.documentElement.removeAttribute('data-ki-color-scheme');
    }
  },
);
