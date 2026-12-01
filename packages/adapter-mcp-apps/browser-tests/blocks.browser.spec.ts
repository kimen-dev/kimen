// @spec:256-catalog-blocks
// @spec:257-states-and-settings-blocks
// @spec:258-pricing-block
// @spec:259-dashboard-and-report-blocks
// @spec:260-agent-chat-blocks
// @spec:261-record-page-blocks
// @spec:262-onboarding-block
import { getBlock } from '@kimen/catalog';
import { afterEach, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { createKimenSurfaceResource } from '../src/index.js';
import { type Fixture, initializeResult, toolResult } from '../tests/spec-messages.js';

declare module 'vitest/browser' {
  interface BrowserCommands {
    scanBlockAccessibility(frameName: string): Promise<unknown[]>;
  }
}

const frameName = 'kimen-blocks-fixture';
const dispose: (() => void)[] = [];
const ui = () => page.frameLocator(page.getByTitle(frameName));

afterEach(() => {
  for (const clean of dispose.splice(0)) clean();
});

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
  return {
    actions: () =>
      received
        .filter((message) => message['method'] === 'tools/call')
        .map((message) => (message['params'] as { arguments?: unknown }).arguments),
    paint: (spec: unknown) => {
      send(toolResult(spec));
    },
    view,
  };
}

it('S3 S7 displays hostile text literally and relays the declared action from an MCP Apps block', async () => {
  const host = await start();
  const states = example('states');
  const markup = '<img src=x onerror=alert(1)>';
  host.paint({ ...states.root, actions: states.actions, description: markup });
  await expect.element(ui().getByText(markup)).toBeVisible();
  expect(host.view.document.querySelector('main img')).toBeNull();
  host.paint({ ...states.root, actions: [], description: 'Should not paint' });
  await ui().getByRole('button', { name: 'Clear filters' }).click();
  await expect.poll(host.actions).toEqual([expect.objectContaining({ action: 'clear-filters' })]);
  await expect.element(ui().getByText(markup)).toBeVisible();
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
  await expect.element(dialog).toBeVisible();
  expect(host.actions()).toHaveLength(1);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect.element(dialog).not.toBeVisible();
  await expect.element(opener).toHaveFocus();
  await expect.poll(host.actions).toHaveLength(2);
  expect(host.actions()[1]).toMatchObject({ action: 'workspace.keep' });
  await opener.click();
  await expect.element(dialog.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Delete workspace' }).click();
  await expect.poll(host.actions).toHaveLength(3);
  expect(host.actions()[2]).toMatchObject({ action: 'workspace.delete' });
  assertBaseColor(host.view);
});

it('S5 uses separate navigation and group views on a narrow Settings surface', async () => {
  const host = await start(470);
  const settings = example('settings');
  host.paint({ ...settings, root: { ...settings.root, view: 'groups' } });
  const groups = ui().getByRole('navigation', { name: 'Settings' });
  await expect.element(groups).toBeVisible();
  await expect.element(ui().getByRole('textbox', { name: 'Name' })).not.toBeVisible();
  const members = groups.getByRole('button', { name: 'Members' });
  (members.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'settings.group', data: { value: 'members' } }]);
  host.paint({ ...settings, root: { ...settings.root, current: 'members' } });
  const heading = ui().getByRole('heading', { name: 'Members' });
  await expect.element(heading).toBeVisible();
  await expect.element(heading).toHaveFocus();
  await expect.element(groups).not.toBeVisible();
  await expect.element(ui().getByRole('textbox', { name: 'Name' })).toHaveValue('Acme Studio');
  await expect.element(ui().getByRole('combobox', { name: 'Language' })).toBeVisible();
  await expect.element(ui().getByRole('switch', { name: 'Weekly summary' })).toBeChecked();
  const back = ui().getByRole('button', { name: 'All settings' });
  await back.click();
  await expect.poll(host.actions).toHaveLength(2);
  expect(host.actions()[1]).toMatchObject({ action: 'settings.back' });
  host.paint({ ...settings, root: { ...settings.root, current: 'members', view: 'groups' } });
  await expect.element(members).toHaveFocus();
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
  await userEvent.keyboard('{Tab}');
  await expect.element(ui().getByRole('button', { name: 'Start free' })).toHaveFocus();
  await userEvent.keyboard('{Tab}');
  await expect.element(ui().getByRole('button', { name: 'Talk to us' })).toHaveFocus();
  const monthly = ui().getByRole('radio', { name: 'Monthly' }).element();
  (monthly as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'billing.period', data: { value: 'year' } }]);
  assertBaseColor(host.view);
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
    if (width < 760) await expect.element(nav).not.toBeVisible();
    else await expect.element(nav).toBeVisible();
  },
);

it('S3 S6 stacks Dashboard plots and reports a keyboard period change', async () => {
  const host = await start(470);
  host.paint(example('dashboard'));
  await expect.element(ui().getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
  await expect.element(ui().getByRole('heading', { name: 'Runs by day' })).toBeVisible();
  await expect.element(ui().getByRole('heading', { name: 'Top tools' })).toBeVisible();
  await expect.element(ui().getByRole('searchbox', { name: 'Search records' })).toBeVisible();
  const charts = [...host.view.document.querySelectorAll('ki-chart')];
  expect(charts).toHaveLength(2);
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

it('S4 renders the Report article with working citations and a chart data view', async () => {
  const host = await start(660);
  host.paint(example('report'));
  await expect.element(ui().getByRole('article', { name: 'Platform health' })).toBeVisible();
  await expect
    .element(ui().getByRole('heading', { level: 1, name: 'Platform health' }))
    .toBeVisible();
  const citation = ui().getByRole('button', { name: 'Source 1: Run history' }).first();
  await expect.element(citation).toBeVisible();
  await citation.click();
  const evidence = ui().getByRole('group', { name: 'Run history' });
  await expect.element(evidence).toBeVisible();
  await expect.element(evidence).toHaveFocus();
  await ui().getByRole('button', { name: 'View data' }).click();
  await expect.element(ui().getByRole('table')).toBeVisible();
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
});

it('S3 renders Agent Workspace as a named conversation beside an artifact', async () => {
  const host = await start();
  host.paint(example('agent-workspace'));
  await expect.element(ui().getByRole('heading', { level: 1, name: 'Run analysis' })).toBeVisible();
  await expect.element(ui().getByRole('textbox', { name: 'Message' })).toBeVisible();
  await expect.element(ui().getByRole('heading', { name: 'Failures by day' })).toBeVisible();
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
});

it('S5 opens the artifact in a compact dialog and returns focus to its trigger', async () => {
  const host = await start(430);
  host.paint(example('agent-workspace'));
  const opener = ui().getByRole('button', { name: 'Open artifact', exact: true });
  await expect.element(opener).toBeVisible();
  await opener.click();
  const dialog = ui().getByRole('dialog', { name: 'Failed runs' });
  await expect.element(dialog).toBeVisible();
  await expect.element(dialog.getByRole('heading', { name: 'Failures by day' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close artifact' }).click();
  await expect.element(dialog).not.toBeVisible();
  await expect.element(opener).toHaveFocus();
});

it('S3 S4 renders Chat Welcome with focus and fills a starter without sending it', async () => {
  const host = await start();
  host.paint(example('chat-welcome'));
  await expect
    .element(ui().getByRole('heading', { level: 1, name: 'What should we build today?' }))
    .toBeVisible();
  await expect.element(ui().getByRole('navigation', { name: 'Chats' })).toBeVisible();
  const prompt = ui().getByRole('textbox', { name: 'Message' });
  await expect.element(prompt).toHaveFocus();
  const starter = ui().getByRole('button', { name: /Chart recent failures/u });
  (starter.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(prompt).toHaveValue('Chart recent failures');
  await expect.element(prompt).toHaveFocus();
  expect(host.actions()).toEqual([]);
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
});

it('S3 S5 renders the Create Record fields in compact reading order and focuses the invalid field', async () => {
  const host = await start(460);
  host.paint(example('create-record'));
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
  await expect.element(name).toHaveFocus();
  expect(host.actions()).toEqual([]);
  await name.fill('Research');
  await create.click();
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'create', data: { 'field-name': 'Research' } }]);
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
});

it('S4 reads a selected record in the narrow List Detail pane and returns to the list', async () => {
  const host = await start(470);
  const spec = example('list-detail');
  host.paint({ ...spec, root: { ...spec.root, view: 'list' } });
  const button = ui().getByRole('button', { name: /Search index is stale/u });
  await expect.element(button).toBeVisible();
  await expect.element(button).toHaveAttribute('aria-current', 'page');
  await button.click();
  await expect.poll(host.actions).toMatchObject([{ action: 'open', data: { value: 't1' } }]);
  host.paint(spec);
  const heading = ui().getByRole('heading', { name: 'Search index is stale' });
  await expect.element(heading).toBeVisible();
  await expect.element(heading).toHaveFocus();
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
  await ui().getByRole('button', { name: 'Back to tickets' }).click();
  await expect.poll(host.actions).toHaveLength(2);
  host.paint({ ...spec, root: { ...spec.root, view: 'list' } });
  await expect.element(button).toHaveFocus();
});

it('S2 S3 exposes an ordered Onboarding checklist and dispatches its current step', async () => {
  const host = await start(470);
  host.paint(example('onboarding'));
  await expect
    .element(ui().getByRole('heading', { level: 1, name: 'Welcome, Mars' }))
    .toBeVisible();
  await expect.element(ui().getByRole('progressbar', { name: 'Setup progress' })).toBeVisible();
  const steps = ui().getByRole('list');
  await expect
    .element(steps.getByRole('listitem').nth(1))
    .toHaveTextContent('Build your first app');
  const help = ui().getByRole('complementary', { name: 'Need help?' });
  await expect.element(help).toBeVisible();
  expect(steps.element().getBoundingClientRect().bottom).toBeLessThan(
    help.element().getBoundingClientRect().top,
  );
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
  const startStep = ui().getByRole('button', { name: 'Ask the agent' });
  (startStep.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.poll(host.actions).toMatchObject([{ action: 'start' }]);
});

it('opens Chat Welcome history from the compact shell', async () => {
  const host = await start(470);
  host.paint(example('chat-welcome'));
  const history = ui().getByRole('navigation', { name: 'Chats' });
  await expect.element(history).not.toBeVisible();
  await ui().getByRole('button', { name: 'Chats' }).click();
  await expect.element(history).toBeVisible();
});
