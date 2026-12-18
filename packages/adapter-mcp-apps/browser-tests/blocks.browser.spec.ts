// @spec:256-catalog-blocks
// @spec:257-states-and-settings-blocks
// @spec:258-pricing-block
// @spec:259-dashboard-and-report-blocks
// @spec:260-agent-chat-blocks
// @spec:261-record-page-blocks
// @spec:262-onboarding-block
import { getBlock, prepareUiSpec, type UiSpecNode } from '@kimen/catalog';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { createKimenSurfaceResource } from '../src/index.js';
import {
  type Fixture,
  hostContextChanged,
  initializeResult,
  resultResponse,
  toolResult,
} from '../tests/spec-messages.js';
import { expectFocused } from './focus.js';

// Vite transforms the raw theme fixture at browser bundling time.
declare global {
  interface ImportMeta {
    glob<T>(
      pattern: string,
      options: { eager: true; query: string; import: string },
    ): Record<string, T>;
  }
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    scanBlockAccessibility(
      frameName: string,
    ): Promise<{ id: string; targets: (string | string[])[][] }[]>;
  }
}

const frameName = 'kimen-blocks-fixture';
const dispose: (() => void)[] = [];
const ui = () => page.frameLocator(page.getByTitle(frameName));
const { innerWidth, innerHeight } = window;

// Wide fixtures must fit inside the runner's viewport. A native modal is
// positioned in the iframe and scrolling the opener cannot bring it into view.
beforeAll(() => page.viewport(1280, 800));
afterAll(() => page.viewport(innerWidth, innerHeight));

afterEach(() => {
  for (const clean of dispose.splice(0)) clean();
});

function requiredElement<T extends Element>(element: T | null | undefined): T {
  if (element == null) throw new Error('Missing fixture element');
  return element;
}

function example(id: string) {
  const block = getBlock(id);
  if (block === undefined) throw new Error(`No block ${id}`);
  return block.example;
}

async function start(width = 1080) {
  const frame = document.createElement('iframe');
  frame.title = frameName;
  frame.name = frameName;
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  frame.style.inlineSize = `${String(width)}px`;
  frame.style.blockSize = '760px';
  const received: Fixture[] = [];
  const send = (message: Fixture) => {
    frame.contentWindow?.postMessage(message, window.location.origin);
  };
  const receive = (event: MessageEvent<Fixture>) => {
    if (event.source !== frame.contentWindow) return;
    received.push(event.data);
    const id = event.data['id'];
    if (event.data['method'] === 'ui/initialize' && typeof id === 'number') {
      send(initializeResult(id, undefined, { theme: 'light' }));
    }
  };
  window.addEventListener('message', receive);
  frame.srcdoc = createKimenSurfaceResource('blocks').text;
  document.body.prepend(frame);
  dispose.push(() => {
    window.removeEventListener('message', receive);
    frame.remove();
  });
  await expect
    .poll(() => received.map((message) => message['method']))
    .toContain('ui/notifications/initialized');
  const view = frame.contentWindow;
  if (view === null) throw new Error('Frame did not open');
  // Send keyboard input to the surface document.
  frame.focus();
  return {
    actions: () =>
      received
        .filter((message) => message['method'] === 'tools/call')
        .map((message) => (message['params'] as { arguments?: unknown }).arguments),
    paint: (spec: unknown) => {
      send(toolResult(spec));
    },
    send,
    reply: (spec: unknown, update?: unknown) => {
      const id = received.findLast((message) => message['method'] === 'tools/call')?.['id'];
      if (typeof id !== 'number') throw new Error('Missing tool request');
      send(resultResponse(id, toolResult(spec, undefined, update)['params'] as Fixture));
    },
    view,
  };
}

it('S3 S7 displays hostile text literally and relays the declared action from an MCP Apps block', async () => {
  const host = await start();
  const states = example('states');
  const markup = '<img src=x onerror=alert(1)>';
  // The supporting text is a text node assigned to the default slot.
  const displayedText = () => {
    const description = host.view.document
      .querySelector('main ki-empty-state')
      ?.shadowRoot?.querySelector('[part~="description"]');
    if (description?.checkVisibility() !== true) return undefined;
    return description
      .querySelector('slot')
      ?.assignedNodes()
      .map((node) => node.textContent)
      .join('');
  };
  host.paint({ ...states.root, actions: states.actions, description: markup });
  await expect.poll(displayedText).toBe(markup);
  expect(host.view.document.querySelector('main img')).toBeNull();
  host.paint({ ...states.root, actions: [], description: 'Should not paint' });
  // Seeing the theme change proves the frame processed the preceding tool result.
  host.send(hostContextChanged({ theme: 'dark' }));
  await expect
    .poll(() => host.view.document.documentElement.getAttribute('data-ki-color-scheme'))
    .toBe('dark');
  expect(displayedText()).toBe(markup);
  await ui().getByRole('button', { name: 'Clear filters' }).click();
  await expect.poll(host.actions).toEqual([expect.objectContaining({ action: 'clear-filters' })]);
});

it('S4 S6 renders an accessible States page on the base token and copies the error id', async () => {
  const host = await start();
  const states = example('states');
  const root = { ...states.root };
  delete root['query'];
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
  Object.defineProperty(host.view.navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  host.paint({
    ...states,
    root: {
      ...root,
      actionLabel: 'Try again',
      copyLabel: 'Copy error ID',
      errorId: 'req_8f3a21',
      errorIdLabel: 'Error ID',
      heading: 'This page didn’t load',
      kind: 'error',
      description: 'We could not reach the server. Your work is saved.',
    },
  });
  await expect.element(ui().getByRole('heading', { level: 1 })).toHaveTextContent('Search');
  expect(host.view.document.querySelectorAll('h1')).toHaveLength(1);
  await expect.element(ui().getByRole('main')).toBeVisible();
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
  await ui().getByRole('button', { name: 'Copy error ID' }).click();
  await expect.poll(() => writeText.mock.calls).toEqual([['req_8f3a21']]);
  assertBaseColor(host.view);
});

function assertBaseColor(view: Window) {
  const main = view.document.querySelector('main');
  if (main === null) throw new Error('Page landmark missing');
  main.style.setProperty('--ki-surface-base', 'rgb(225, 233, 239)');
  expect(view.getComputedStyle(main).backgroundColor).toBe('rgb(225, 233, 239)');
}

it('S2 S3 S4 S6 saves one Settings card and confirms the danger action independently', async () => {
  const host = await start();
  host.paint(example('settings'));
  await expect.element(ui().getByRole('heading', { level: 1 })).toHaveTextContent('Settings');
  await expect.element(ui().getByRole('navigation', { name: 'Settings' })).toBeVisible();
  const current = ui().getByRole('button', { name: 'General' });
  await expect.element(current).toHaveAttribute('aria-current', 'page');
  expect(host.view.getComputedStyle(current.element()).borderInlineStartStyle).toBe('solid');
  expect(
    parseFloat(host.view.getComputedStyle(current.element()).borderInlineStartWidth),
  ).toBeGreaterThan(
    parseFloat(
      host.view.getComputedStyle(ui().getByRole('button', { name: 'Members' }).element())
        .borderInlineStartWidth,
    ),
  );
  const name = ui().getByRole('textbox', { name: 'Name' });
  await name.fill('Updated studio');
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
  await ui().getByRole('button', { name: 'Save workspace' }).click();
  await expect.poll(host.actions).toHaveLength(1);
  const [saved] = host.actions() as { action: string; data: Record<string, unknown> }[];
  if (saved === undefined) throw new Error('Missing Save action');
  expect(saved.action).toBe('workspace.save');
  const { 'workspace-name': workspaceName, language, summary, ...buttonProps } = saved.data;
  expect({ language, summary, workspaceName }).toEqual({
    language: 'en',
    summary: true,
    workspaceName: 'Updated studio',
  });
  expect(buttonProps).toEqual({ size: 'sm', type: 'button', variant: 'primary' });
  const opener = ui().getByRole('button', { name: 'Delete workspace…' });
  (opener.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  const dialog = ui().getByRole('dialog', { name: 'Delete workspace' });
  const cancel = ui().getByRole('button', { name: 'Cancel', exact: true });
  await expect.element(dialog).toBeVisible();
  expect(host.actions()).toHaveLength(1);
  await cancel.click();
  await expect.element(dialog).not.toBeInTheDocument();
  await expectFocused(opener);
  await expect.poll(host.actions).toHaveLength(2);
  expect(host.actions()[1]).toMatchObject({ action: 'workspace.keep' });
  await opener.click();
  await expect.element(dialog).toBeVisible();
  await expect.element(cancel).toBeEnabled();
  await ui().getByRole('button', { name: 'Delete workspace', exact: true }).click();
  await expect.poll(host.actions).toHaveLength(3);
  expect(host.actions()[2]).toMatchObject({ action: 'workspace.delete' });
  assertBaseColor(host.view);
});

it('S2 saves the longest workspace name and renders the persisted value on a fresh surface', async () => {
  const host = await start();
  const spec = example('settings');
  const cards = spec.root['cards'] as { fields: object[] }[];
  const [workspace, ...otherCards] = cards;
  if (workspace === undefined) throw new Error('Missing workspace card');
  const [field, ...otherFields] = workspace.fields;
  const atLimit = 'a'.repeat(300);
  const withName = (value: string) => ({
    ...spec,
    root: {
      ...spec.root,
      cards: [{ ...workspace, fields: [{ ...field, value }, ...otherFields] }, ...otherCards],
    },
  });
  host.paint(withName(atLimit));
  const name = ui().getByRole('textbox', { name: 'Name' });
  await expect.element(name).toHaveValue(atLimit);
  (name.element() as HTMLElement).focus();
  await userEvent.keyboard('{End}b');
  await ui().getByRole('button', { name: 'Save workspace' }).click();
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'workspace.save', data: { 'workspace-name': atLimit } }]);
  const [saved] = host.actions() as { data: { 'workspace-name': string } }[];
  if (saved === undefined) throw new Error('Missing saved name');
  host.view.frameElement?.remove();
  const fresh = await start();
  fresh.paint(withName(saved.data['workspace-name']));
  await expect.element(name).toHaveValue(atLimit);
});

it('S5 uses separate navigation and group views on a narrow Settings surface', async () => {
  const host = await start(470);
  const settings = example('settings');
  host.paint({ ...settings, root: { ...settings.root, view: 'groups' } });
  const groups = ui().getByRole('navigation', { name: 'Settings' });
  await expect.element(groups).toBeVisible();
  await expect.element(ui().getByRole('textbox', { name: 'Name' })).not.toBeInTheDocument();
  const members = groups.getByRole('button', { name: 'Members' });
  (members.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'settings.group', data: { value: 'members' } }]);
  host.paint({ ...settings, root: { ...settings.root, current: 'members' } });
  const heading = ui().getByRole('heading', { name: 'Members' });
  await expect.element(heading).toBeVisible();
  await expectFocused(heading);
  await expect.element(groups).not.toBeInTheDocument();
  await expect.element(ui().getByRole('textbox', { name: 'Name' })).toHaveValue('Acme Studio');
  await expect.element(ui().getByRole('combobox', { name: 'Language' })).toBeVisible();
  await expect.element(ui().getByRole('switch', { name: 'Weekly summary' })).toBeChecked();
  const back = ui().getByRole('button', { name: 'All settings' });
  await back.click();
  await expect.poll(host.actions).toHaveLength(2);
  expect(host.actions()[1]).toMatchObject({ action: 'settings.back' });
  host.paint({ ...settings, root: { ...settings.root, current: 'members', view: 'groups' } });
  await expectFocused(members);
});

it('S2 S3 S4 S5 exposes accessible Pricing and reports the keyboard-selected interval', async () => {
  const host = await start(470);
  host.paint(example('pricing'));
  await expect.element(ui().getByRole('heading', { level: 1 })).toHaveTextContent('Plans');
  await expect.element(ui().getByRole('table', { name: 'Compare plans' })).toBeVisible();
  await expect.element(ui().getByRole('img', { name: 'Included' }).first()).toBeVisible();
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
  const names = ['Pro', 'Free', 'Enterprise'];
  const plans = names.map((name) => ui().getByRole('region', { name }).element());
  expect([
    ...host.view.document.querySelectorAll('[data-ki-block-layout="plan-grid"] > section'),
  ]).toEqual(plans);
  expect(
    [...host.view.document.querySelectorAll('thead th')].map((header) => header.textContent),
  ).toEqual(['Feature', ...names]);
  for (const [index, plan] of plans.entries()) {
    const next = plans[index + 1];
    if (next)
      expect(plan.getBoundingClientRect().bottom).toBeLessThan(next.getBoundingClientRect().top);
  }
  const trial = ui().getByRole('button', { name: 'Start a trial' });
  (trial.element() as HTMLElement).focus();
  await expectFocused(trial);
  await userEvent.keyboard('{Tab}');
  await expectFocused(ui().getByRole('button', { name: 'Start free' }));
  await userEvent.keyboard('{Tab}');
  await expectFocused(ui().getByRole('button', { name: 'Talk to us' }));
  const monthly = ui().getByRole('radio', { name: 'Monthly' }).element();
  (monthly as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'billing.period', data: { value: 'year' } }]);
  assertBaseColor(host.view);
});

it('S3 confines long comparison values and absent feature labels to the scroll frame', async () => {
  const host = await start(390);
  const spec = example('pricing');
  const compare = spec.root['compare'] as { rows: { feature: string; values: unknown[] }[] };
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      compare: {
        ...compare,
        rows: [
          {
            feature: 'Apps',
            values: [
              '3',
              'Priority onboarding, advanced team permissions, and expanded audit export',
              false,
            ],
          },
        ],
      },
    },
  });
  const frame = ui().getByRole('region', { name: 'Compare plans' });
  await expect.element(frame).toBeVisible();
  await expect.element(frame.getByRole('cell', { name: /Not included/u })).toBeVisible();
  const document = host.view.document.documentElement;
  expect(document.scrollWidth).toBe(document.clientWidth);
  const scroller = frame.element();
  expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
  scroller.scrollLeft = scroller.scrollWidth;
  await expect.poll(() => scroller.scrollLeft).toBeGreaterThan(0);
});

it.each([759, 760, 780])(
  'uses outer surface width %i for both responsive patterns',
  async (width) => {
    const host = await start(width + 40);
    const mount = host.view.document.getElementById('kimen-surface');
    if (mount === null) throw new Error('Missing packaged surface');
    mount.style.inlineSize = `${String(width)}px`;
    host.paint(example('pricing'));
    const pro = ui().getByRole('region', { name: 'Pro' });
    const free = ui().getByRole('region', { name: 'Free' });
    await expect.element(pro).toBeVisible();
    expect(
      free.element().getBoundingClientRect().top > pro.element().getBoundingClientRect().bottom,
    ).toBe(width < 760);
    host.paint(example('settings'));
    await expect.element(ui().getByRole('heading', { name: 'General' })).toBeVisible();
    const nav = ui().getByRole('navigation', { name: 'Settings' });
    if (width < 760) await expect.element(nav).not.toBeInTheDocument();
    else await expect.element(nav).toBeVisible();
  },
);

it('S1 S3 S6 stacks Dashboard plots and reports a keyboard period change', async () => {
  const host = await start(470);
  host.paint(example('dashboard'));
  await expect.element(ui().getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
  await expect.element(ui().getByRole('heading', { name: 'Runs by day' })).toBeVisible();
  await expect.element(ui().getByRole('heading', { name: 'Top tools' })).toBeVisible();
  await expect.element(ui().getByRole('searchbox', { name: 'Search records' })).toBeVisible();
  const charts = [...host.view.document.querySelectorAll('ki-chart')];
  expect(charts.map((chart) => chart.getAttribute('type'))).toEqual(['bar', 'bar-list']);
  await expect.element(ui().getByRole('grid', { name: 'Recent runs' })).toBeVisible();
  expect(charts[0]?.getBoundingClientRect().bottom).toBeLessThan(
    charts[1]?.getBoundingClientRect().top ?? 0,
  );
  assertBaseColor(host.view);
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);

  const period = ui().getByRole('radio', { name: '7 days' });
  await expect.element(period).toBeChecked();
  (period.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(host.actions).toMatchObject([{ action: 'period', data: { value: '30d' } }]);
});

it('S6 gives short period labels readable space beside a long choice', async () => {
  const host = await start(390);
  const spec = example('dashboard');
  const longLabel = 'An unusually long, valid period choice '.repeat(5).trim();
  host.paint({
    ...spec,
    actions: [...spec.actions, 'export'],
    root: {
      ...spec.root,
      export: { label: 'Export', action: 'export' },
      periods: {
        ...(spec.root['periods'] as object),
        options: [
          { key: 'all', label: longLabel },
          { key: '7d', label: '7 days' },
          { key: '30d', label: '30 days' },
        ],
      },
    },
  });
  const long = ui().getByRole('radio', { name: longLabel });
  const short = ui().getByRole('radio', { name: '7 days' });
  const medium = ui().getByRole('radio', { name: '30 days' });
  await expect.element(long).toBeVisible();
  await expect.element(ui().getByRole('button', { name: 'Export' })).toBeVisible();
  const sizes = [long, short, medium].map((option) => option.element().getBoundingClientRect());
  expect(sizes.map(({ width }) => Math.round(width))).toEqual(
    Array<number>(3).fill(Math.round(sizes[0]?.width ?? 0)),
  );
  expect(sizes.map(({ height }) => height)).toEqual(Array<number>(3).fill(sizes[0]?.height ?? 0));
  const label = medium.element().querySelector('.label');
  expect(label?.getBoundingClientRect().width).toBeGreaterThan(35);
});

it('displays and searches the authored Dashboard identifier', async () => {
  const host = await start();
  const spec = example('dashboard');
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      table: {
        title: 'Recent runs',
        columns: [{ key: 'id', label: 'Run ID' }],
        data: {
          rows: [
            { id: 'r1', cells: ['RUN-521'] },
            { id: 'r2', cells: ['RUN-522'] },
          ],
        },
      },
    },
  });
  await expect.element(ui().getByText('RUN-521', { exact: true })).toBeVisible();
  const otherRun = ui().getByText('RUN-522', { exact: true });
  await expect.element(otherRun).toBeVisible();
  const search = ui().getByRole('searchbox', { name: 'Search records' });
  await search.fill('RUN-521');
  await expect.element(ui().getByText('RUN-521', { exact: true })).toBeVisible();
  await expect.element(otherRun).not.toBeInTheDocument();
});

it('S2 S4 renders the Report article with working citations and a chart data view', async () => {
  const host = await start(660);
  const spec = example('report');
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      next: [{ text: 'Investigate the remaining slow run.', refs: ['alerts'] }],
      sources: [
        ...(spec.root['sources'] as object[]),
        { id: 'alerts', title: 'Alert history', snippet: 'The service flagged a slow run.' },
      ],
    },
  });
  await expect.element(ui().getByRole('article', { name: 'Platform health' })).toBeVisible();
  await expect
    .element(ui().getByRole('heading', { level: 1, name: 'Platform health' }))
    .toBeVisible();
  const citation = ui().getByRole('button', { name: 'Source 1: Run history' }).first();
  await expect.element(citation).toBeVisible();
  await citation.click();
  const evidence = ui().getByRole('group', { name: 'Run history' });
  await expect.element(evidence).toBeVisible();
  await expectFocused(evidence);
  await ui().getByRole('button', { name: 'Source 2: Alert history' }).click();
  await expectFocused(ui().getByRole('group', { name: 'Alert history' }));
  await ui().getByRole('button', { name: 'View data' }).click();
  await expect.element(ui().getByRole('table')).toBeVisible();
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
});

it('S1 S3 renders the workspace response and prompt in a named region beside its artifact', async () => {
  const host = await start();
  host.paint(example('agent-workspace'));
  await expect.element(ui().getByRole('heading', { level: 1, name: 'Run analysis' })).toBeVisible();
  const conversation = ui().getByRole('region', { name: 'Conversation', exact: true });
  const artifact = ui().getByRole('region', { name: 'Failed runs', exact: true });
  await expect.element(conversation.getByText('Failures rose on Thursday.')).toBeVisible();
  await expect.element(conversation.getByRole('textbox', { name: 'Message' })).toBeVisible();
  await expect.element(artifact).toBeVisible();
  await expect.element(ui().getByRole('heading', { name: 'Failures by day' })).toBeVisible();
  await expect.element(artifact.getByRole('radio', { name: 'Code' })).not.toBeInTheDocument();
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
});

it('S5 S7 opens the artifact in a compact dialog and returns focus to its trigger', async () => {
  const host = await start(430);
  host.paint(example('agent-workspace'));
  const opener = ui().getByRole('button', { name: 'Open artifact', exact: true });
  await expect.element(opener).toBeVisible();
  (opener.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  const dialog = ui().getByRole('dialog', { name: 'Failed runs' });
  await expect.element(dialog).toBeVisible();
  // The chart is slotted into the artifact, which is itself slotted into the dialog.
  await expect.element(ui().getByRole('heading', { name: 'Failures by day' })).toBeVisible();
  const artifact = ui().getByRole('region', { name: 'Failed runs', exact: true });
  await expect
    .element(artifact.getByRole('button', { name: 'Open artifact' }))
    .not.toBeInTheDocument();
  await expect.element(artifact.getByRole('radio', { name: 'Code' })).not.toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  await expect.element(dialog).not.toBeInTheDocument();
  await expectFocused(opener);
});

it.each([256, 257, 300])(
  'S5 relays both compact artifact actions with a %i-character heading',
  async (length) => {
    const host = await start(430);
    const spec = example('agent-workspace');
    const title = `${'Incident analysis '.padEnd(length - 1, 'weekly data ')}.`;
    host.paint({
      ...spec,
      actions: [...spec.actions, 'change-version'],
      root: {
        ...spec.root,
        artifact: {
          ...(spec.root['artifact'] as object),
          title,
          versions: 2,
          changeVersion: 'change-version',
        },
      },
    });

    await ui().getByRole('button', { name: 'Open artifact', exact: true }).click();
    await expect.element(ui().getByRole('dialog')).toBeVisible();
    // The artifact controls are slotted into the dialog; query from the frame.
    await ui().getByRole('button', { name: 'Download', exact: true }).click();
    const next = ui().getByRole('button', { name: 'Next version', exact: true });
    await expect.element(next).toBeEnabled();
    (next.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');

    await expect.poll(host.actions).toMatchObject([
      { action: 'download', data: { heading: title, kind: 'chart', version: 1 } },
      { action: 'change-version', data: { heading: title, kind: 'chart', version: 2 } },
    ]);
  },
);

it('S2 S3 S4 S6 renders Chat Welcome with focus and fills a starter without sending it', async () => {
  const host = await start();
  host.paint(example('chat-welcome'));
  await expect
    .element(ui().getByRole('heading', { level: 1, name: 'What should we build today?' }))
    .toBeVisible();
  const history = ui().getByRole('navigation', { name: 'Chats' });
  await expect.element(history.getByRole('button', { name: 'Weekly report' })).toBeVisible();
  await expect
    .element(history.getByRole('button', { name: 'Options for Weekly report' }))
    .not.toBeInTheDocument();
  const prompt = ui().getByRole('textbox', { name: 'Message' });
  await expectFocused(prompt);
  const skip = ui().getByRole('link', { name: 'Skip to main content' });
  (skip.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expectFocused(ui().getByRole('main'));
  const starter = ui().getByRole('button', { name: /Chart recent failures/u });
  (starter.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(prompt).toHaveValue('Chart recent failures');
  await expectFocused(prompt);
  expect(host.actions()).toEqual([]);
  // axe resolves the built-in link's fragment with document.getElementById.
  // The shell resolves the actual main at runtime, as checked above.
  const violations = await commands.scanBlockAccessibility(frameName);
  expect(
    violations.flatMap(({ id, targets }) => {
      if (id !== 'region') return [{ id, targets }];
      const remaining = targets.filter(([path, ...rest]) => {
        return rest.length !== 0 || !Array.isArray(path) || path.join(' > ') !== 'ki-app-shell > a';
      });
      return remaining.length === 0 ? [] : [{ id, targets: remaining }];
    }),
  ).toEqual([]);
  await history.getByRole('button', { name: 'Weekly report' }).click();
  await expect.poll(host.actions).toMatchObject([{ action: 'open', data: { id: 'weekly' } }]);
});

it('S1 S3 S5 renders the Create Record fields in compact reading order and focuses the invalid field', async () => {
  const host = await start(460);
  const spec = example('create-record');
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      sections: [
        ...(spec.root['sections'] as object[]),
        {
          key: 'data',
          title: 'Data',
          why: 'Choose a storage location.',
          fields: [{ key: 'region', type: 'text', label: 'Data region', required: true }],
        },
      ],
    },
  });
  await expect
    .element(ui().getByRole('heading', { level: 1, name: 'New workspace' }))
    .toBeVisible();
  const group = ui().getByRole('region', { name: 'Basics' });
  await expect.element(group).toBeVisible();
  const name = group.getByRole('textbox', { name: 'Name' });
  await expect.element(name).toBeVisible();
  expect(
    group.getByText('Names appear in menus and invites.').element().getBoundingClientRect().bottom,
  ).toBeLessThan(name.element().getBoundingClientRect().top);
  const create = ui().getByRole('button', { name: 'Create workspace' });
  (create.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expectFocused(name);
  expect(host.actions()).toEqual([]);
  const data = ui().getByRole('region', { name: 'Data' });
  const region = data.getByRole('textbox', { name: 'Data region' });
  await expect.element(region).toBeVisible();
  expect(
    data.getByText('Choose a storage location.').element().getBoundingClientRect().bottom,
  ).toBeLessThan(region.element().getBoundingClientRect().top);
  await name.fill('Research');
  (create.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expectFocused(region);
  expect(host.actions()).toEqual([]);
  await userEvent.keyboard('{Enter}');
  await expectFocused(region);
  expect(host.actions()).toEqual([]);
  await region.fill('Europe');
  await userEvent.keyboard('{Enter}');
  await expect.poll(host.actions).toHaveLength(1);
  await create.click();
  await expect.poll(host.actions).toHaveLength(2);
  const [keyboard, pointer] = host.actions();
  expect(keyboard).toEqual(pointer);
  expect(keyboard).toMatchObject({
    action: 'create',
    data: { 'field-name': 'Research', 'field-region': 'Europe' },
  });
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
});

it('S2 S4 reads a selected record in the narrow List Detail pane and returns to the list', async () => {
  const host = await start(470);
  const authored = example('list-detail');
  const spec = {
    ...authored,
    root: {
      ...authored.root,
      list: {
        ...(authored.root['list'] as object),
        columns: ['id', 'title', 'status', 'notes'],
        data: {
          rows: [
            { id: 't1', cells: ['T1', 'Search index is stale', 'Open', 'Rebuild queued'] },
            { id: 't2', cells: ['T2', 'Export failed', 'Closed', 'Exports recovered'] },
          ],
        },
      },
      detail: {
        ...(authored.root['detail'] as object),
        tabs: [
          { key: 'details', label: 'Details' },
          { key: 'notes', label: 'Notes', body: 'notes' },
        ],
      },
    },
  };
  host.paint({ ...spec, root: { ...spec.root, view: 'list' } });
  const button = ui().getByRole('button', { name: /Search index is stale/u });
  await expect.element(button).toBeVisible();
  await expect.element(button).toHaveAttribute('aria-current', 'page');
  const heading = ui().getByRole('heading', { name: 'Search index is stale' });
  await expect.element(heading).not.toBeInTheDocument();
  await button.click();
  await expect.poll(host.actions).toMatchObject([{ action: 'open', data: { value: 't1' } }]);
  host.paint(spec);
  await expect.element(heading).toBeVisible();
  await expectFocused(heading);
  await expect.element(button).not.toBeInTheDocument();
  await expect.element(ui().getByRole('navigation', { name: 'Tickets' })).not.toBeInTheDocument();
  await ui().getByRole('tab', { name: 'Notes' }).click();
  const notes = ui().getByRole('tabpanel', { name: 'Notes' });
  await expect.element(notes).toHaveTextContent('Rebuild queued');
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
  await ui().getByRole('button', { name: 'Back to tickets' }).click();
  await expect.poll(host.actions).toHaveLength(2);
  host.paint({ ...spec, root: { ...spec.root, view: 'list' } });
  await expectFocused(button);
  await expect.element(heading).not.toBeInTheDocument();
});

it('S1 S2 S3 exposes an ordered Onboarding checklist and dispatches its current step', async () => {
  const host = await start(470);
  const spec = example('onboarding');
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      progress: { ...(spec.root['progress'] as object), summary: '2 of 2 steps complete' },
    },
  });
  await expect
    .element(ui().getByRole('heading', { level: 1, name: 'Welcome, Mars' }))
    .toBeVisible();
  const progress = ui().getByRole('progressbar', { name: 'Setup progress' });
  await expect.element(progress).toHaveAttribute('aria-valuenow', '1');
  await expect.element(progress).toHaveAttribute('aria-valuemax', '2');
  await expect.element(ui().getByText('1 / 2', { exact: true })).toBeVisible();
  const steps = ui().getByRole('list');
  const current = steps.getByRole('listitem').nth(1);
  await expect.element(current.getByText('Build your first app', { exact: true })).toBeVisible();
  const help = ui().getByRole('complementary', { name: 'Need help?' });
  await expect.element(help).toBeVisible();
  expect(steps.element().getBoundingClientRect().bottom).toBeLessThan(
    help.element().getBoundingClientRect().top,
  );
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
  expect(current.element().querySelector('ki-button[variant="primary"]')?.textContent).toBe(
    'Ask the agent',
  );
  const startStep = ui().getByRole('button', { name: 'Ask the agent' });
  (startStep.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.poll(host.actions).toMatchObject([{ action: 'start' }]);
});

it('opens Chat Welcome history from the compact shell', async () => {
  const host = await start(470);
  host.paint(example('chat-welcome'));
  const trigger = ui().getByRole('button', { name: 'Chats' });
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  const history = ui().getByRole('navigation', { name: 'Chats' });
  await expect.element(history).not.toBeInTheDocument();
  const prompt = ui().getByRole('textbox', { name: 'Message' });
  await prompt.fill('A new chat should clear this draft');
  await trigger.click();
  await expect.element(history).toBeVisible();
  const startChat = history.getByRole('button', { name: 'New chat' });
  (startChat.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(ui().getByRole('dialog', { name: 'Chats' })).not.toBeInTheDocument();
  await expect.element(prompt).toHaveValue('');
  await expectFocused(prompt);
});

it('S8 opens embedded Chat Welcome history at the available width with one main landmark', async () => {
  const host = await start();
  const mount = host.view.document.getElementById('kimen-surface');
  if (mount === null) throw new Error('Missing packaged surface');
  mount.style.inlineSize = '470px';
  const spec = example('chat-welcome');
  host.paint({
    ...spec,
    root: {
      component: 'main',
      slots: { '': [{ component: 'h1', slots: { '': ['Workspace'] } }, spec.root] },
    },
  });
  await expect.element(ui().getByRole('main')).toBeVisible();
  await expect.element(ui().getByRole('heading', { level: 1, name: 'Workspace' })).toBeVisible();
  await expect
    .element(ui().getByRole('heading', { level: 2, name: 'What should we build today?' }))
    .toBeVisible();
  const history = ui().getByRole('navigation', { name: 'Chats' });
  const trigger = ui().getByRole('button', { name: 'Chats' });
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect.element(history).not.toBeInTheDocument();
  await trigger.click();
  await expect.element(history.getByRole('button', { name: 'Weekly report' })).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.element(history).not.toBeInTheDocument();
  await expectFocused(trigger);
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
});

it('keeps the compact artifact open and within keyboard reach on a full version response', async () => {
  const host = await start(430);
  const spec = example('agent-workspace');
  const artifact = { ...(spec.root['artifact'] as Record<string, unknown>) };
  delete artifact['chart'];
  const initial = {
    ...spec,
    actions: [...spec.actions, 'change-version'],
    root: {
      ...spec.root,
      artifact: {
        ...artifact,
        kind: 'text',
        body: 'Initial analysis',
        version: 1,
        versions: 2,
        changeVersion: 'change-version',
      },
    },
  };
  host.paint(initial);
  const opener = ui().getByRole('button', { name: 'Open artifact', exact: true });
  await opener.click();
  const dialog = ui().getByRole('dialog', { name: 'Failed runs' });
  const visiblePreview = () => {
    const preview = host.view.document.querySelector('ki-dialog ki-artifact > [slot="preview"]');
    return preview?.checkVisibility() ? preview.textContent : undefined;
  };
  await expect.element(dialog).toBeVisible();
  await expect.poll(visiblePreview).toBe('Initial analysis');
  const next = ui().getByRole('button', { name: 'Next version' });
  await expect.element(next).toBeEnabled();
  (next.element() as HTMLElement).focus();
  await expectFocused(next);
  await userEvent.keyboard('{Enter}');
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'change-version', data: { version: 2 } }]);
  await expectFocused(next);
  const previousDialog = dialog.element();
  host.reply({
    ...initial,
    root: {
      ...initial.root,
      artifact: { ...initial.root.artifact, body: 'Updated analysis', version: 2 },
    },
  });
  await expect.element(dialog).toBeVisible();
  await expect.poll(visiblePreview).toBe('Updated analysis');
  expect(dialog.element()).not.toBe(previousDialog);
  await expect.element(next).toBeDisabled();
  await expectFocused(ui().getByRole('button', { name: 'Previous version' }));
  await userEvent.keyboard('{Escape}');
  await expect.element(dialog).not.toBeInTheDocument();
  await expectFocused(opener);
});

function findNode(
  node: UiSpecNode,
  matches: (node: UiSpecNode) => boolean,
): UiSpecNode | undefined {
  if (matches(node)) return node;
  return Object.values(node.slots ?? {})
    .flat()
    .flatMap((child) => (typeof child === 'string' ? [] : (findNode(child, matches) ?? [])))[0];
}

it('keeps List Detail typing and split position through row patches and full responses', async () => {
  const host = await start();
  const authored = example('list-detail');
  const spec = {
    ...authored,
    root: {
      ...authored.root,
      filter: { label: 'Ticket filters', searchLabel: 'Search tickets', action: 'filter' },
    },
  };
  host.paint(spec);
  const split = ui().getByRole('separator', { name: 'Resize ticket list' });
  await expect.element(split).toHaveAttribute('aria-valuenow', '40');
  (split.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(() => split.element().getAttribute('aria-valuenow')).not.toBe('40');
  const size = split.element().getAttribute('aria-valuenow');
  const search = ui().getByRole('searchbox', { name: 'Search tickets' });
  await search.fill('St');
  await expect.poll(host.actions).toHaveLength(1);
  const input = search.element() as HTMLInputElement;
  input.setSelectionRange(1, 1);
  const withRow = (title: string, search: string) => ({
    ...spec,
    root: {
      ...spec.root,
      filter: { ...spec.root.filter, search },
      list: {
        ...(authored.root['list'] as object),
        data: { rows: [{ id: 't1', cells: ['T1', title, 'Open'] }] },
      },
    },
  });
  const patched = withRow('Stale search index', 'St');
  vi.stubGlobal(
    Symbol.for('kimen.icon-registry.v1'),
    new Map([
      ['plus', '<path />'],
      ['ellipsis-vertical', '<path />'],
    ]),
  );
  const expanded = prepareUiSpec(patched);
  vi.unstubAllGlobals();
  if (!expanded.ok) throw new Error(JSON.stringify(expanded.diagnostics));
  const rows = findNode(expanded.spec.root, ({ component }) => component === 'nav');
  expect(rows?.id).toBeDefined();
  host.reply(patched, {
    baseRevision: 1,
    batch: { ops: [{ op: 'replace', id: rows?.id, node: rows }] },
  });
  await expect.element(ui().getByRole('button', { name: /Stale search index/u })).toBeVisible();
  expect(search.element()).toBe(input);
  await expectFocused(search);
  expect(input.selectionStart).toBe(1);

  await userEvent.keyboard('a');
  await expect.poll(host.actions).toHaveLength(2);
  host.reply(withRow('Search index: latest', 'St'));
  await expect.element(ui().getByRole('button', { name: /Search index: latest/u })).toBeVisible();
  await expectFocused(search);
  await expect.element(search).toHaveValue('Sat');
  expect((search.element() as HTMLInputElement).selectionStart).toBe(2);
  await expect.poll(() => split.element().getAttribute('aria-valuenow')).toBe(size);
  await userEvent.keyboard('f');
  await expect.poll(host.actions).toMatchObject([
    { action: 'filter', data: { value: JSON.stringify({ search: 'St', timeRange: '' }) } },
    { action: 'filter', data: { value: JSON.stringify({ search: 'Sat', timeRange: '' }) } },
    { action: 'filter', data: { value: JSON.stringify({ search: 'Saft', timeRange: '' }) } },
  ]);
});

it('returns from an initial Onboarding tour to its completed checklist step on Escape', async () => {
  const host = await start();
  const spec = example('onboarding');
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      tour: {
        steps: [{ step: 'connect', title: 'Connected data', description: 'Data is ready.' }],
      },
    },
  });
  const dialog = ui().getByRole('dialog', { name: 'Connected data' });
  await expect.element(dialog).toBeVisible();
  (dialog.element() as HTMLElement).focus();
  await expectFocused(dialog);
  await userEvent.keyboard('{Escape}');
  await expect.element(dialog).not.toBeInTheDocument();
  await expectFocused(ui().getByRole('listitem').filter({ hasText: 'Connect data' }));
});

it('keeps desktop artifact version controls within keyboard reach after a full response', async () => {
  const host = await start();
  const spec = example('agent-workspace');
  const artifact = {
    ...(spec.root['artifact'] as object),
    changeVersion: 'version',
    version: 1,
    versions: 2,
  };
  const initial = {
    ...spec,
    actions: [...spec.actions, 'version'],
    root: { ...spec.root, artifact },
  };
  host.paint(initial);
  const next = ui().getByRole('button', { name: 'Next version' });
  await expect.element(next).toBeEnabled();
  (next.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.poll(host.actions).toMatchObject([{ action: 'version', data: { version: 2 } }]);
  host.reply({
    ...initial,
    root: { ...initial.root, artifact: { ...artifact, version: 2 } },
  });
  await expect.element(next).toBeDisabled();
  await expectFocused(ui().getByRole('button', { name: 'Previous version' }));
  await userEvent.keyboard('{Enter}');
  await expect.poll(host.actions).toMatchObject([
    { action: 'version', data: { version: 2 } },
    { action: 'version', data: { version: 1 } },
  ]);
});

it('keeps the List Detail filter trigger focused when the host returns filtered records', async () => {
  const host = await start(430);
  const spec = example('list-detail');
  const options = {
    key: 'status',
    label: 'Status',
    choices: [{ value: 'mine', label: 'Assigned to me' }],
  };
  const filter = { ...(spec.root['filter'] as object), options };
  const initial = { ...spec, root: { ...spec.root, view: 'list', filter } };
  host.paint(initial);
  const trigger = ui().getByRole('button', { name: 'Status', exact: true });
  await expect.element(trigger).toBeVisible();
  (trigger.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(ui().getByRole('menuitemradio', { name: 'Assigned to me' })).toBeVisible();
  await userEvent.keyboard('{End}{Enter}');
  await expect.poll(host.actions).toMatchObject([{ action: 'filter' }]);
  await expectFocused(trigger);
  host.reply({
    ...initial,
    root: {
      ...initial.root,
      filter: { ...filter, options: { ...options, value: 'mine' } },
      list: {
        ...(spec.root['list'] as object),
        data: { rows: [{ id: 't1', cells: ['T1', 'Charts in dark mode', 'Open'] }] },
      },
    },
  });
  await expect.element(ui().getByRole('button', { name: /Charts in dark mode/u })).toBeVisible();
  await expectFocused(trigger);
});

it('keeps edits and the draft status when Save draft receives a full response', async () => {
  const host = await start();
  const spec = example('create-record');
  const draft = { action: 'save', label: 'Save draft', status: 'Unsaved draft' };
  const initial = {
    ...spec,
    actions: [...spec.actions, 'save'],
    root: {
      ...spec.root,
      draft,
      sections: [
        {
          key: 'basics',
          title: 'Basics',
          why: 'Describe the workspace.',
          fields: [{ key: 'description', label: 'Description', type: 'textarea' }],
        },
      ],
    },
  };
  host.paint(initial);
  const description = ui().getByRole('textbox', { name: 'Description' });
  await description.fill('Text at save');
  await ui().getByRole('button', { name: 'Save draft' }).click();
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'save', data: { 'field-description': 'Text at save' } }]);
  const status = ui().getByRole('status').filter({ hasText: 'Unsaved draft' }).element();
  await description.fill('New edits while saving');
  (description.element() as HTMLTextAreaElement).setSelectionRange(9, 9);
  host.reply({
    ...initial,
    root: {
      ...initial.root,
      draft: { ...draft, status: 'Draft saved just now' },
      sections: initial.root.sections.map((section) => ({
        ...section,
        fields: section.fields.map((field) => ({ ...field, value: 'Text at save' })),
      })),
    },
  });
  const saved = ui().getByRole('status').filter({ hasText: 'Draft saved just now' });
  await expect.element(saved).toBeVisible();
  expect(saved.element()).toBe(status);
  await expectFocused(description);
  await expect.element(description).toHaveValue('New edits while saving');
  expect((description.element() as HTMLTextAreaElement).selectionStart).toBe(9);
});

it('S10 announces one, zero and restored matches in the filter bar', async () => {
  const host = await start(390);
  const spec = example('list-detail');
  const initial = { ...spec, root: { ...spec.root, view: 'list' } };
  host.paint(initial);
  const count = () =>
    host.view.document
      .querySelector('ki-filter-bar')
      ?.shadowRoot?.querySelector('[part="results"][role="status"]')
      ?.textContent.trim();
  await expect.poll(count).toBe('1 results');
  const search = ui().getByRole('searchbox', { name: 'Search tickets' });
  await search.fill('unknown');
  await expect.poll(host.actions).toHaveLength(1);
  const empty: Record<string, unknown> = {
    ...initial.root,
    filter: { ...(spec.root['filter'] as object), search: 'unknown' },
    list: { ...(spec.root['list'] as object), data: { rows: [] } },
  };
  delete empty['current'];
  host.reply({ ...spec, root: empty });
  await expect.poll(count).toBe('0 results');
  await expect
    .element(ui().getByRole('navigation', { name: 'Tickets' }))
    .toHaveTextContent('No matching tickets');
  await expectFocused(search);
  await search.fill('');
  await expect.poll(host.actions).toHaveLength(2);
  host.reply(initial);
  await expect.poll(count).toBe('1 results');
  await expectFocused(search);
});

it('S6 S7 S8 composes quick filters, one current row, typed detail fields and record overflow', async () => {
  const host = await start(1200);
  const spec = example('list-detail');
  const root = {
    ...spec.root,
    create: { label: 'New ticket', action: 'create', icon: 'plus' },
    list: {
      ...(spec.root['list'] as object),
      columns: ['id', 'title', 'status', 'reporter', 'body'],
      meta: ['id', 'reporter'],
      badgeTones: { Urgent: 'danger' },
      data: {
        rows: [
          {
            id: 't1',
            cells: [
              'T1',
              'Search index is stale',
              'Urgent',
              'Leo Martín',
              'Results lag behind the source.',
            ],
          },
        ],
      },
    },
    filter: {
      ...(spec.root['filter'] as object),
      options: {
        key: 'status',
        label: 'Status',
        presentation: 'chips',
        multiple: true,
        choices: [
          { value: 'open', label: 'Open' },
          { value: 'mine', label: 'Assigned to me' },
        ],
        value: ['open'],
      },
    },
    detail: {
      ...(spec.root['detail'] as object),
      idField: 'id',
      fields: [
        { key: 'status', label: 'Status', presentation: 'badge' },
        { key: 'reporter', label: 'Reporter', presentation: 'avatar' },
      ],
      tabs: [{ key: 'details', label: 'Details', body: 'body' }],
      actions: [{ label: 'Assign to me', action: 'assign' }],
      overflow: { label: 'More actions', items: [{ label: 'Resolve', action: 'resolve' }] },
    },
  };
  host.paint({ ...spec, actions: spec.actions, root });
  const row = ui().getByRole('button', { name: /Search index is stale/u });
  await expect.element(row).toHaveAttribute('aria-current', 'page');
  const doc = host.view.document;
  const rowHost = requiredElement(
    doc.querySelector('[data-ki-block-layout="record-row"] ki-button'),
  );
  const bounds = row.element().getBoundingClientRect();
  const label = requiredElement(rowHost.querySelector('p + p'));
  const badge = requiredElement(rowHost.querySelector('ki-badge'));
  expect(label.getBoundingClientRect().bottom).toBeLessThanOrEqual(bounds.bottom);
  expect(badge.getBoundingClientRect().right).toBeLessThanOrEqual(bounds.right);
  expect(host.view.getComputedStyle(label).fontSize).toBe('12px');
  expect(badge.getAttribute('tone')).toBe('danger');
  const detail = ui().getByRole('region', { name: 'Ticket details' });
  const heading = detail.getByRole('heading', { name: 'Search index is stale' });
  await expect.element(heading).toBeVisible();
  const titleStyle = host.view.getComputedStyle(heading.element());
  expect(titleStyle.fontFamily).toContain('Newsreader');
  expect(titleStyle.fontSize).toBe('18px');
  expect(titleStyle.fontWeight).toBe('700');
  const recordId = requiredElement(
    detail.element().querySelector('[data-ki-block-layout="bar"] > p'),
  );
  expect(recordId.textContent).toBe('T1');
  expect(host.view.getComputedStyle(recordId).fontSize).toBe('12px');
  expect(recordId.getBoundingClientRect().bottom).toBeLessThan(
    heading.element().getBoundingClientRect().top,
  );
  const body = requiredElement(detail.element().querySelector('ki-tab-panel > p'));
  expect(host.view.getComputedStyle(body).fontSize).toBe('13px');
  expect(detail.element().querySelector('ki-description ki-badge')?.getAttribute('tone')).toBe(
    'danger',
  );
  expect(detail.element().querySelector('ki-description ki-avatar')?.getAttribute('initials')).toBe(
    'LM',
  );
  const toolbar = requiredElement(doc.querySelector('ki-filter-bar'));
  const create = toolbar.querySelector('ki-button');
  expect(create?.querySelector('ki-icon')?.getAttribute('name')).toBe('plus');
  const searchField = requiredElement(toolbar.shadowRoot?.querySelector('ki-input'));
  expect(toolbar.getBoundingClientRect().height).toBeLessThan(66);
  expect(requiredElement(create).getBoundingClientRect().left).toBeGreaterThan(
    searchField.getBoundingClientRect().right,
  );
  const mine = ui().getByRole('button', { name: 'Assigned to me', exact: true });
  await mine.click();
  await expect.element(mine).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => host.actions().length).toBe(1);
  expect(host.actions()[0]).toMatchObject({ action: 'filter' });
  const filterAction = host.actions()[0] as { data: { value: string } };
  expect(JSON.parse(filterAction.data.value)).toMatchObject({
    status: ['open', 'mine'],
    search: '',
  });
  host.reply({
    ...spec,
    root: {
      ...root,
      filter: { ...root.filter, options: { ...root.filter.options, value: ['open', 'mine'] } },
    },
  });
  await expectFocused(mine);
  await expect.element(mine).toHaveAttribute('aria-pressed', 'true');
  const overflow = ui().getByRole('button', { name: 'More actions', exact: true });
  await overflow.click();
  await expect.element(ui().getByRole('menuitem', { name: 'Resolve', exact: true })).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expectFocused(overflow);
  await userEvent.keyboard('{Enter}');
  await expect.element(ui().getByRole('menuitem', { name: 'Resolve', exact: true })).toBeVisible();
  await userEvent.keyboard('{Enter}');
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'filter' }, { action: 'resolve', data: { value: 't1' } }]);
  await ui().getByRole('button', { name: 'New ticket', exact: true }).click();
  await expect
    .poll(host.actions)
    .toMatchObject([
      { action: 'filter' },
      { action: 'resolve', data: { value: 't1' } },
      { action: 'create' },
    ]);
});

it('S9 bounds the desktop split and keeps the opened record in the list viewport', async () => {
  const host = await start(1200);
  const spec = example('list-detail');
  const rows = Array.from({ length: 16 }, (_, index) => ({
    id: `t${String(index + 1)}`,
    cells: [`T${String(index + 1)}`, `Ticket ${String(index + 1)}`, 'Open'],
  }));
  const root = { ...spec.root, list: { ...(spec.root['list'] as object), data: { rows } } };
  host.paint({ ...spec, root });
  const last = ui().getByRole('button', { name: /Ticket 16/u });
  await last.click();
  await expect.poll(host.actions).toMatchObject([{ action: 'open', data: { value: 't16' } }]);
  const panel = () => requiredElement(host.view.document.querySelector('ki-split-panel'));
  expect(panel().getBoundingClientRect().height).toBeCloseTo(320, 0);
  const before = host.view.scrollY;
  host.reply({ ...spec, root: { ...root, current: 't16' } });
  const heading = ui().getByRole('heading', { name: 'Ticket 16', exact: true });
  await expectFocused(heading);
  await expect
    .poll(() => {
      const pane = panel().shadowRoot?.querySelector('[part="start"]');
      if (!pane) return false;
      const bounds = pane.getBoundingClientRect();
      const row = last.element().getBoundingClientRect();
      return row.top >= bounds.top && row.bottom <= bounds.bottom;
    })
    .toBe(true);
  expect(host.view.scrollY).toBe(before);
});

it('S7 lays out List Detail in all four themes at desktop, tablet and phone widths', async () => {
  const host = await start(1200);
  const spec = example('list-detail');
  const doc = host.view.document;
  const overlay = Object.values(
    import.meta.glob<string>('../../tokens/dist/css/tokens.material3.css', {
      eager: true,
      query: '?raw',
      import: 'default',
    }),
  )[0];
  if (!overlay) throw new Error('Missing Material 3 tokens');
  const Sheet = (host.view as Window & typeof globalThis).CSSStyleSheet;
  const sheet = new Sheet();
  sheet.replaceSync(overlay);
  doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
  const longTitle = 'Search index is stale '.repeat(10).trim();
  const root = {
    ...spec.root,
    list: {
      ...(spec.root['list'] as object),
      columns: ['id', 'title', 'status', 'body'],
      data: {
        rows: [{ id: 't1', cells: ['T1', longTitle, 'Urgent', 'The index needs attention.'] }],
      },
    },
    detail: {
      ...(spec.root['detail'] as object),
      tabs: [{ key: 'details', label: 'Details', body: 'body' }],
    },
  };
  for (const width of [1200, 760, 390]) {
    const frame = page.getByTitle(frameName).element() as HTMLIFrameElement;
    frame.style.inlineSize = `${String(width)}px`;
    host.paint({ ...spec, root: { ...root, view: 'list' } });
    const row = ui().getByRole('button', { name: /Search index is stale/u });
    await expect.element(row).toBeVisible();
    for (const theme of ['onmars', 'material3']) {
      doc.documentElement.setAttribute('data-ki-theme', theme);
      for (const scheme of ['light', 'dark']) {
        doc.documentElement.setAttribute('data-ki-color-scheme', scheme);
        const rowHost = requiredElement(
          doc.querySelector('[data-ki-block-layout="record-row"] ki-button'),
        );
        const badge = requiredElement(rowHost.querySelector('ki-badge'));
        const rowBounds = row.element().getBoundingClientRect();
        const badgeBounds = badge.getBoundingClientRect();
        expect(badgeBounds.right).toBeLessThanOrEqual(rowBounds.right);
        expect(badgeBounds.left).toBeGreaterThanOrEqual(rowBounds.left);
        expect(badgeBounds.width).toBeGreaterThan(0);
        expect(doc.documentElement.scrollWidth).toBeLessThanOrEqual(
          doc.documentElement.clientWidth,
        );
        const toolbar = requiredElement(doc.querySelector('ki-filter-bar'));
        const action = requiredElement(toolbar.querySelector('ki-button'));
        const search = requiredElement(toolbar.shadowRoot?.querySelector('ki-input'));
        expect(action.getBoundingClientRect().right).toBeLessThanOrEqual(
          toolbar.getBoundingClientRect().right,
        );
        if (width === 1200)
          expect(
            Math.abs(action.getBoundingClientRect().top - search.getBoundingClientRect().top),
          ).toBeLessThan(8);
      }
    }
    host.paint({ ...spec, root: { ...root, view: 'detail' } });
    const heading = ui().getByRole('heading', { name: longTitle, exact: true });
    await expect.element(heading).toBeVisible();
    if (width === 390)
      await expect.element(ui().getByRole('button', { name: 'Back to tickets' })).toBeVisible();
    for (const theme of ['onmars', 'material3']) {
      doc.documentElement.setAttribute('data-ki-theme', theme);
      for (const scheme of ['light', 'dark']) {
        doc.documentElement.setAttribute('data-ki-color-scheme', scheme);
        const title = heading.element();
        expect(host.view.getComputedStyle(title).fontSize).toBe(
          theme === 'onmars' ? '18px' : '22px',
        );
        expect(title.getBoundingClientRect().right).toBeLessThanOrEqual(
          doc.documentElement.clientWidth,
        );
        const paragraph = requiredElement(
          doc.querySelector('[data-ki-block-layout="record-detail"] ki-tab-panel > p'),
        );
        expect(host.view.getComputedStyle(paragraph).fontSize).toBe(
          theme === 'onmars' ? '13px' : '14px',
        );
      }
    }
  }
});
