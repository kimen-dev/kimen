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

async function start(width = 1080, theme: 'light' | 'dark' = 'light') {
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
      send(initializeResult(id, undefined, { theme }));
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

function errorState() {
  const states = example('states');
  const root = { ...states.root };
  delete root['query'];
  return {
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
  };
}

it('S4 S6 renders an accessible States page on the base token and copies the error id', async () => {
  const host = await start();
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
  Object.defineProperty(host.view.navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  host.paint(errorState());
  await expect.element(ui().getByRole('heading', { level: 1 })).toHaveTextContent('Search');
  expect(host.view.document.querySelectorAll('h1')).toHaveLength(1);
  await expect.element(ui().getByRole('main')).toBeVisible();
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
  const errorId = ui().getByText('req_8f3a21', { exact: true }).element();
  const caption = errorId.parentElement;
  if (caption === null) throw new Error('Missing error caption');
  expect(host.view.getComputedStyle(caption).fontSize).toBe('12px');
  expect(host.view.getComputedStyle(caption).gap).toBe('4px');
  expect(host.view.getComputedStyle(errorId).fontFamily).toContain('Mono');
  expect(host.view.getComputedStyle(errorId).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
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
  const member = ui().getByRole('button', { name: 'Members' });
  expect(host.view.getComputedStyle(current.element()).backgroundColor).not.toBe(
    host.view.getComputedStyle(member.element()).backgroundColor,
  );
  expect(host.view.getComputedStyle(current.element()).borderInlineStartWidth).toBe('0px');
  const name = ui().getByRole('textbox', { name: 'Name' });
  await name.fill('Updated studio');
  const summarySwitch = ui().getByRole('switch', { name: 'Weekly summary' });
  await summarySwitch.click();
  await expect.element(summarySwitch).not.toBeChecked();
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
  await ui().getByRole('button', { name: 'Save workspace' }).click();
  await expect.poll(host.actions).toHaveLength(1);
  const [saved] = host.actions() as { action: string; data: Record<string, unknown> }[];
  if (saved === undefined) throw new Error('Missing Save action');
  expect(saved.action).toBe('workspace.save');
  const { 'workspace-name': workspaceName, language, summary, ...buttonProps } = saved.data;
  expect({ language, summary, workspaceName }).toEqual({
    language: 'en',
    summary: false,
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
    ...Array.from(
      host.view.document.querySelectorAll('[data-ki-block-layout="plan-grid"] > section'),
    ).filter((plan) => plan.checkVisibility()),
  ]).toEqual(plans);
  expect(
    [...host.view.document.querySelectorAll('thead th')].map((header) => header.textContent),
  ).toEqual(['Feature', 'Free', 'Pro', 'Enterprise']);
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

it('S7 blocks a Settings save with a host validation message', async () => {
  const host = await start();
  const spec = example('settings');
  const cards = structuredClone(spec.root['cards']) as { fields: Record<string, unknown>[] }[];
  const field = cards[0]?.fields[0];
  if (field === undefined) throw new Error('Missing workspace field');
  field['custom-error'] = 'Name is already in use';
  host.paint({ ...spec, root: { ...spec.root, cards } });
  const name = ui().getByRole('textbox', { name: 'Name' });
  await expect.element(name).toBeVisible();
  await ui().getByRole('button', { name: 'Save workspace' }).click();
  await expectFocused(name);
  await expect.element(name).toHaveAccessibleDescription('Name is already in use');
  expect(host.actions()).toEqual([]);
  await name.fill('Available studio');
  await ui().getByRole('button', { name: 'Save workspace' }).click();
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'workspace.save', data: { 'workspace-name': 'Available studio' } }]);
});

it('S8 embeds a state heading at the requested level', async () => {
  const host = await start(390);
  const spec = example('states');
  const embedded = { ...spec.root, headingLevel: 3 };
  delete (embedded as Record<string, unknown>)['pageTitle'];
  host.paint({
    ...spec,
    root: {
      component: 'section',
      slots: { '': [{ component: 'h2', slots: { '': ['Team searches'] } }, embedded] },
    },
  });
  await expect
    .element(ui().getByRole('heading', { level: 2, name: 'Team searches' }))
    .toBeVisible();
  await expect
    .element(ui().getByRole('heading', { level: 3, name: 'No results for “webhok”' }))
    .toBeVisible();
  expect(ui().getByRole('heading', { level: 2 }).elements()).toHaveLength(1);
});

it.each([1, 2])('S7 renders %i plan tiers and matched comparison cells', async (count) => {
  const host = await start();
  const spec = example('pricing');
  const indices = count === 1 ? [1] : [0, 1];
  const plans = spec.root['plans'] as { name: string }[];
  const compare = spec.root['compare'] as { rows: { values: unknown[] }[] };
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      plans: indices.map((index) => plans[index]),
      compare: {
        ...compare,
        rows: compare.rows.map((row) => ({
          ...row,
          values: indices.map((index) => row.values[index]),
        })),
      },
    },
  });
  await expect.element(ui().getByRole('region', { name: 'Pro' })).toBeVisible();
  expect(
    ui()
      .getByRole('columnheader')
      .elements()
      .map((cell) => cell.textContent),
  ).toEqual(['Feature', ...indices.map((index) => plans[index]?.name)]);
  expect(host.view.document.querySelectorAll('tbody tr:first-child td')).toHaveLength(count);
  await ui().getByRole('button', { name: 'Start a trial' }).click();
  await expect.poll(host.actions).toMatchObject([{ action: 'plan.pro' }]);
});

const [material3Css] = Object.values(
  import.meta.glob<string>('../../tokens/dist/css/tokens.material3.css', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
);

// The standalone surface has onmars tokens. Apply the reference theme's
// published stylesheet to this same document, as a consumer would.
function applyBlockTheme(view: Window, theme: string, scheme: string) {
  const doc = view.document;
  if (theme === 'material3' && doc.documentElement.getAttribute('data-ki-theme') !== theme) {
    const Sheet = doc.defaultView?.CSSStyleSheet;
    if (Sheet === undefined || material3Css === undefined)
      throw new Error('Missing theme stylesheet');
    const sheet = new Sheet();
    sheet.replaceSync(material3Css);
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
    doc.documentElement.setAttribute('data-ki-theme', theme);
  }
  doc.documentElement.setAttribute('data-ki-color-scheme', scheme);
}

it.each([390, 760, 1200])(
  'S4 S6 paints Settings, Pricing and States at %i px in each theme',
  async (width) => {
    const host = await start(width + 40);
    const doc = host.view.document;
    const mount = doc.getElementById('kimen-surface');
    if (mount === null) throw new Error('Missing packaged surface');
    mount.style.inlineSize = `${String(width)}px`;
    const style = (element: Element) => host.view.getComputedStyle(element);
    const geometry = (selector: string) => {
      const element = doc.querySelector(selector);
      if (element === null) throw new Error(`Missing ${selector}`);
      return element.getBoundingClientRect();
    };
    for (const [theme, scheme] of [
      ['onmars', 'light'],
      ['onmars', 'dark'],
      ['material3', 'light'],
      ['material3', 'dark'],
    ] as const) {
      applyBlockTheme(host.view, theme, scheme);
      host.paint(example('settings'));
      for (const [key, name, help] of [
        ['summary', 'Weekly summary', 'An email every Monday with runs, spend and failures.'],
        ['notify', 'Run failures', 'Get an email when a run fails.'],
      ] as const) {
        const toggle = ui().getByRole('switch', { name });
        await expect.element(toggle).toBeVisible();
        await expect.element(toggle).toHaveAccessibleDescription(help);
        const selector = `ki-switch[name="${key}"]`;
        const track = doc.querySelector(selector)?.shadowRoot?.querySelector('[part="track"]');
        if (track === null || track === undefined) throw new Error('Missing switch track');
        const label = geometry(`${selector} strong`);
        const effect = geometry(`${selector} p`);
        const painted = track.getBoundingClientRect();
        expect(label.left).toBe(effect.left);
        expect(painted.left).toBeGreaterThan(effect.right);
        expect(painted.top + painted.height / 2).toBeCloseTo((label.top + effect.bottom) / 2, 0);
      }
      const workspaceHeading = ui()
        .getByRole('region', { name: 'Workspace', exact: true })
        .getByRole('heading', { name: 'Workspace', level: 3, exact: true });
      await expect.element(workspaceHeading).toBeVisible();
      const heading = workspaceHeading.element();
      expect(style(heading).fontSize).toBe(theme === 'onmars' ? '15px' : '16px');
      expect(style(heading).fontWeight).toBe(theme === 'onmars' ? '600' : '500');
      const danger = ui().getByRole('region', { name: 'Delete workspace' }).element();
      const description = danger.querySelector('p');
      if (description === null) throw new Error('Missing danger description');
      expect(style(danger).paddingInlineStart).toBe('20px');
      expect(style(description).fontSize).toBe(theme === 'onmars' ? '13px' : '14px');
      if (width >= 760) {
        const nav = ui().getByRole('navigation', { name: 'Settings' }).element();
        const selected = ui().getByRole('button', { name: 'General' }).element();
        const inactive = ui().getByRole('button', { name: 'Members' }).element();
        expect(nav.getBoundingClientRect().bottom).toBeCloseTo(
          geometry('[data-ki-block-layout="settings-content"]').bottom,
          0,
        );
        const caption = nav.querySelector('p');
        if (caption === null) throw new Error('Missing navigation caption');
        expect(style(caption).fontSize).toBe('11px');
        expect(style(caption).textTransform).toBe('uppercase');
        expect(style(nav).borderInlineEndWidth).toBe('1px');
        expect(style(nav).borderInlineStartWidth).toBe('0px');
        expect(style(selected).backgroundColor).not.toBe(style(inactive).backgroundColor);
        expect(style(inactive).borderInlineStartWidth).toBe('0px');
        expect(inactive.getBoundingClientRect().height).toBeGreaterThanOrEqual(36);
        expect(parseFloat(style(inactive).borderStartStartRadius)).toBeLessThan(12);
      }
      host.paint(example('pricing'));
      const pro = ui().getByRole('region', { name: 'Pro' });
      await expect.element(pro).toBeVisible();
      const free = ui().getByRole('region', { name: 'Free' }).element();
      const proCard = pro.element();
      if (width < 760)
        expect(proCard.getBoundingClientRect().bottom).toBeLessThan(
          free.getBoundingClientRect().top,
        );
      else
        expect(free.getBoundingClientRect().right).toBeLessThan(
          proCard.getBoundingClientRect().left,
        );
      for (const plan of [
        free,
        proCard,
        ui().getByRole('region', { name: 'Enterprise' }).element(),
      ]) {
        const name = plan.querySelector('h2');
        const price = plan.querySelector('strong');
        const button = plan
          .querySelector('ki-button')
          ?.shadowRoot?.querySelector('[part="button"]');
        if (!name || !price || !button) throw new Error('Incomplete plan card');
        expect(name.getBoundingClientRect().bottom).toBeLessThan(price.getBoundingClientRect().top);
        expect(style(name).fontSize).toBe(theme === 'onmars' ? '15px' : '16px');
        expect(style(plan).paddingInlineStart).toBe('20px');
        expect(style(price).fontSize).toBe('28px');
        expect(style(price).fontWeight).toBe('500');
        expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(40);
      }
      const note = proCard.querySelector('div');
      if (note === null) throw new Error('Missing recommendation note');
      expect(style(note).fontSize).toBe('12px');
      expect(
        [...doc.querySelectorAll('ki-button[variant="primary"]')].filter((button) =>
          button.checkVisibility(),
        ),
      ).toHaveLength(1);
      expect(style(proCard).borderInlineStartWidth).toBe('2px');
      const primaryColors = {
        onmars: { light: 'rgb(29, 26, 22)', dark: 'rgb(237, 235, 231)' },
        material3: { light: 'rgb(103, 80, 164)', dark: 'rgb(208, 188, 255)' },
      };
      expect(style(proCard).borderInlineStartColor).toBe(primaryColors[theme][scheme]);
      host.paint(errorState());
      const error = ui().getByText('req_8f3a21', { exact: true });
      await expect.element(error).toBeVisible();
      const errorId = error.element();
      const caption = errorId.parentElement;
      if (caption === null) throw new Error('Missing error caption');
      expect(style(caption).fontSize).toBe('12px');
      expect(style(caption).gap).toBe('4px');
      expect(style(errorId).fontFamily).toContain('Mono');
      expect(style(errorId).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    }
  },
);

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
  await expect
    .element(ui().getByRole('heading', { level: 1, name: 'Run analysis' }))
    .toBeInTheDocument();
  const conversation = ui().getByRole('region', { name: 'Conversation', exact: true });
  const artifact = ui().getByRole('region', { name: 'Failed runs', exact: true });
  await expect.element(conversation.getByText('Failures rose on Thursday.')).toBeVisible();
  await expect.element(conversation.getByRole('textbox', { name: 'Message' })).toBeVisible();
  await expect.element(artifact).toBeVisible();
  await expect.element(ui().getByRole('heading', { name: 'Failures by day' })).toBeInTheDocument();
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
  await expect.element(ui().getByRole('heading', { name: 'Failures by day' })).toBeInTheDocument();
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
  const group = ui().getByRole('group', { name: 'Basics' });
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
  const data = ui().getByRole('group', { name: 'Data' });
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

it('S11 S12 validates a schema section and collects its live answers with inline switches', async () => {
  const host = await start();
  const spec = example('create-record');
  const initial = {
    ...spec,
    actions: [...spec.actions, 'save'],
    root: {
      ...spec.root,
      draft: { label: 'Save draft', action: 'save', status: 'Unsaved' },
      defs: {
        basics: {
          type: 'object',
          properties: {
            name: { type: 'string', title: 'Name' },
            private: { type: 'boolean', title: 'Private workspace', default: true },
          },
          required: ['name'],
        },
      },
      sections: [
        {
          key: 'basics',
          title: 'Basics',
          why: 'Workspace identity.',
          schema: { $ref: '#/defs/basics' },
        },
        {
          key: 'preferences',
          title: 'Preferences',
          why: 'Choose settings.',
          fields: [{ key: 'notify', type: 'switch', label: 'Notify members' }],
        },
      ],
    },
  };
  host.paint(initial);
  const name = ui().getByRole('textbox', { name: 'Name' });
  const privacy = ui().getByRole('switch', { name: 'Private workspace' });
  const notify = ui().getByRole('switch', { name: 'Notify members' });
  await expect.element(privacy).toBeChecked();
  await ui().getByRole('button', { name: 'Save draft' }).click();
  await expectFocused(name);
  expect(host.actions()).toEqual([]);
  await name.fill('Research');
  await privacy.click();
  await notify.click();
  await ui().getByRole('button', { name: 'Save draft' }).click();
  await expect.poll(host.actions).toMatchObject([
    {
      action: 'save',
      data: { 'field-name': 'Research', 'field-private': false, 'field-notify': true },
    },
  ]);
  await privacy.click();
  host.reply({
    ...initial,
    root: {
      ...initial.root,
      draft: { ...initial.root.draft, status: 'Saved' },
      defs: {
        basics: {
          ...initial.root.defs.basics,
          properties: {
            name: { ...initial.root.defs.basics.properties.name, default: 'Research' },
            private: { ...initial.root.defs.basics.properties.private, default: false },
          },
        },
      },
    },
  });
  await expect.element(ui().getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  await expect.element(privacy).toBeChecked();
  await ui().getByRole('button', { name: 'Create workspace' }).click();
  await expect.poll(host.actions).toMatchObject([
    { action: 'save' },
    {
      action: 'create',
      data: { 'field-name': 'Research', 'field-private': true, 'field-notify': true },
    },
  ]);
});

it('S13 exposes the invite search placeholder and option description', async () => {
  const host = await start();
  const spec = example('create-record');
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      sections: [
        {
          key: 'members',
          title: 'Members',
          why: 'Invite people.',
          fields: [
            {
              key: 'invite',
              type: 'combobox',
              label: 'Invite',
              placeholder: 'Search people',
              options: [{ key: 'ana', label: 'Ana Ruiz', description: 'ana@example.com' }],
            },
          ],
        },
      ],
    },
  });
  const combo = ui().getByRole('combobox', { name: 'Invite' });
  await expect.element(combo).toHaveAttribute('placeholder', 'Search people');
  await combo.fill('Ana');
  const option = ui().getByRole('option', { name: 'Ana Ruiz', exact: true });
  await expect.element(option).toHaveAccessibleDescription('ana@example.com');
  await option.click();
  await ui().getByRole('button', { name: 'Create workspace' }).click();
  await expect
    .poll(host.actions)
    .toMatchObject([{ action: 'create', data: { 'field-invite': '["ana"]' } }]);
});

it('keeps the full-width Create Record action bar at the viewport bottom while scrolling', async () => {
  const host = await start(390);
  const spec = example('create-record');
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      sections: Array.from({ length: 5 }, (_, index) => ({
        key: `section-${String(index)}`,
        title: `Section ${String(index + 1)}`,
        why: 'Describe this section.',
        fields: [
          { key: `name-${String(index)}`, type: 'text', label: `Name ${String(index + 1)}` },
          {
            key: `description-${String(index)}`,
            type: 'textarea',
            label: `Description ${String(index + 1)}`,
          },
        ],
      })),
    },
  });
  await expect.element(ui().getByRole('textbox', { name: 'Name 1', exact: true })).toBeVisible();
  const bar = host.view.document.querySelector('[data-ki-block-layout="form-actions"]');
  if (bar === null) throw new Error('Missing action bar');
  expect(host.view.document.documentElement.scrollHeight).toBeGreaterThan(host.view.innerHeight);
  expect(bar.getBoundingClientRect().bottom).toBeCloseTo(host.view.innerHeight, 0);
  host.view.scrollBy(0, 250);
  await expect.poll(() => host.view.scrollY).toBeGreaterThan(0);
  expect(bar.getBoundingClientRect().bottom).toBeCloseTo(host.view.innerHeight, 0);
});

// The packaged surface carries onmars; tests load the reference theme into the
// same document with material3Css, declared once above.

it.each(
  [1200, 760, 390].flatMap((width) =>
    ['light', 'dark', 'material3-light', 'material3-dark'].map((theme) => ({ width, theme })),
  ),
)('paints the record form and checklist at $width px in $theme', async ({ width, theme }) => {
  const host = await start(width);
  const doc = host.view.document;
  host.send(hostContextChanged({ theme: theme.endsWith('dark') ? 'dark' : 'light' }));
  await expect
    .poll(() => doc.documentElement.getAttribute('data-ki-color-scheme'))
    .toBe(theme.endsWith('dark') ? 'dark' : 'light');
  if (theme.startsWith('material3')) {
    if (material3Css === undefined) throw new Error('Missing reference theme');
    const Sheet = Reflect.get(host.view, 'CSSStyleSheet') as typeof CSSStyleSheet;
    const sheet = new Sheet();
    sheet.replaceSync(material3Css);
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
    doc.documentElement.setAttribute('data-ki-theme', 'material3');
  }
  const rect = (element: Element) => element.getBoundingClientRect();
  const painted = (element: Element) => host.view.getComputedStyle(element);
  const element = (selector: string) => {
    const match = doc.querySelector(selector);
    if (match === null) throw new Error(`Missing ${selector}`);
    return match;
  };
  const record = example('create-record');
  host.paint({
    ...record,
    actions: [...record.actions, 'save'],
    root: {
      ...record.root,
      sections: [
        ...(record.root['sections'] as object[]),
        {
          key: 'data',
          title: 'Data',
          why: 'Choose a location.',
          fields: [{ key: 'region', type: 'text', label: 'Region' }],
        },
      ],
      draft: { action: 'save', label: 'Save draft', status: 'Unsaved' },
    },
  });
  const group = ui().getByRole('group', { name: 'Basics' });
  await expect.element(group.getByRole('textbox', { name: 'Name' })).toBeVisible();
  const form = element('ki-form');
  const card = form.shadowRoot?.querySelector('.form');
  if (card === null || card === undefined) throw new Error('Missing form surface');
  const reason = group.getByText('Names appear in menus and invites.').element();
  const field = element('ki-input[name="name"]');
  const actions = element('[data-ki-block-layout="form-actions"]');
  const main = element('main');
  expect(painted(card).backgroundColor).toBe(painted(main).backgroundColor);
  expect(painted(card).borderBlockStartWidth).toBe('0px');
  expect(painted(group.element()).borderBlockStartWidth).toBe('0px');
  expect(painted(group.element()).paddingBlockStart).toBe('24px');
  expect(painted(element('[data-ki-block-layout="fields"]')).rowGap).toBe('16px');
  expect(painted(ui().getByRole('group', { name: 'Data' }).element()).borderBlockStartWidth).toBe(
    '1px',
  );
  expect(rect(actions).width).toBeCloseTo(rect(main).width, 0);
  expect(painted(actions).position).toBe('sticky');
  expect(rect(actions).height).toBeGreaterThanOrEqual(65);
  expect(painted(actions).backgroundColor).not.toBe(painted(main).backgroundColor);
  expect(rect(field).width).toBeLessThanOrEqual(416);
  if (width >= 760) {
    expect(rect(field).width).toBeCloseTo(416, 0);
    expect(rect(field).left - rect(reason).left).toBeCloseTo(232, 0);
  } else {
    expect(rect(reason).bottom).toBeLessThan(rect(field).top);
  }
  if (!theme.startsWith('material3')) {
    expect(painted(group.getByRole('heading', { name: 'Basics' }).element()).fontSize).toBe('15px');
    expect(painted(reason).fontSize).toBe('13px');
  }

  const onboarding = example('onboarding');
  const [done, current] = onboarding.root['steps'] as object[];
  host.paint({
    ...onboarding,
    root: {
      ...onboarding.root,
      steps: [
        { ...done, description: 'Completed yesterday' },
        { ...current, description: 'Ask the agent for a dashboard' },
      ],
    },
  });
  const list = ui().getByRole('list');
  const step = list.getByRole('listitem').nth(1);
  const button = step.getByRole('button', { name: 'Ask the agent' });
  await expect.element(button).toBeVisible();
  const help = ui().getByRole('complementary', { name: 'Need help?' });
  const heading = ui().getByRole('heading', { name: 'Welcome, Mars' });
  const marker = element('[data-ki-block-layout="step-number"]');
  expect(rect(marker).width).toBeCloseTo(20, 0);
  expect(rect(marker).height).toBeCloseTo(20, 0);
  expect(painted(marker).backgroundColor).not.toBe(painted(step.element()).backgroundColor);
  expect(painted(list.element()).listStyleType).toBe('none');
  const doneStep = list.getByRole('listitem').nth(0).element();
  expect(doneStep.querySelector('[data-ki-block-layout="step-number"]')).toBeNull();
  expect(doneStep.querySelector('ki-icon[name="circle-check"]')).not.toBeNull();
  const doneTitle = list.getByText('Connect data', { exact: true }).element();
  expect(painted(doneTitle).textDecorationLine).toContain('line-through');
  expect(help.element().querySelector('ki-feature-icon ki-icon[name="lightbulb"]')).not.toBeNull();
  expect(
    help.element().querySelector('ki-button ki-icon[slot="start"][name="play"]'),
  ).not.toBeNull();
  const hide = ui().getByRole('button', { name: 'Hide for now' }).element();
  expect(rect(hide).right).toBeCloseTo(rect(list.element()).right, 0);
  const title = step.getByText('Build your first app', { exact: true }).element();
  if (width >= 760) {
    expect(rect(help.element()).width).toBeCloseTo(208, 0);
    expect(rect(help.element()).left - rect(list.element()).right).toBeCloseTo(24, 0);
    expect(rect(help.element()).top).toBeLessThanOrEqual(rect(heading.element()).top + 1);
    expect(rect(button.element()).left).toBeGreaterThan(rect(title).right);
    expect(rect(button.element()).top).toBeLessThan(rect(step.element()).bottom - 12);
  } else {
    expect(rect(help.element()).top).toBeGreaterThan(rect(list.element()).bottom);
  }
  if (!theme.startsWith('material3')) {
    expect(painted(doneTitle).fontSize).toBe('13px');
    expect(painted(doneTitle).fontWeight).toBe('600');
    if (width === 1200) expect(rect(step.element()).height).toBeCloseTo(66, 0);
    expect(painted(help.getByRole('heading').element()).fontSize).toBe('13px');
  }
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

const dashboardRecords = {
  title: 'Recent runs',
  pageSize: 4,
  tones: { Passed: 'success', Running: 'info', Failed: 'danger' },
  columns: [
    { key: 'agent', label: 'Agent', sortable: true },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'tokens', label: 'Tokens', type: 'number', sortable: true },
    { key: 'ms', label: 'Time', numeric: true, unit: 'ms' },
  ],
  data: {
    rows: [
      { id: 'r0', cells: ['Support triage', 'Passed', 18240, 842] },
      { id: 'r1', cells: ['Weekly report', 'Running', 9120, 2960] },
      { id: 'r2', cells: ['Release notes', 'Passed', 6610, 1320] },
      { id: 'r3', cells: ['Search reindex', 'Failed', 2240, 4210] },
      { id: 'r4', cells: ['Onboarding mail', 'Passed', 3020, 610] },
    ],
  },
};

function populatedDashboard() {
  const spec = example('dashboard');
  return {
    ...spec,
    actions: [...spec.actions, 'export'],
    root: {
      ...spec.root,
      export: { label: 'Export', action: 'export' },
      ranking: {
        title: 'Top tools',
        description: 'Last 7 days',
        highlight: 'search_docs',
        data: {
          rows: [
            { label: 'search_docs', value: 3840 },
            { label: 'create_ticket', value: 2320 },
            { label: 'query_metrics', value: 1705 },
            { label: 'send_email', value: 980 },
          ],
        },
      },
      table: dashboardRecords,
    },
  };
}

function populatedReport() {
  const spec = example('report');
  return {
    ...spec,
    root: {
      ...spec.root,
      kpis: [
        { key: 'p95', label: 'p95 latency', value: 455, unit: 'ms', refs: ['runs'] },
        { key: 'success', label: 'Success rate', value: 98.1, unit: '%', refs: ['runs'] },
        { key: 'cost', label: 'Cost per run', value: 0.13, unit: '€', refs: ['runs'] },
      ],
    },
  };
}

it('S7 exposes typed record values, ordering and four-record pages', async () => {
  const host = await start(760);
  host.paint(populatedDashboard());
  const grid = ui().getByRole('grid', { name: 'Recent runs' });
  await expect.element(grid.getByText('18,240', { exact: true })).toBeVisible();
  await expect.element(grid.getByText('842', { exact: true })).toBeVisible();
  const dataTable = host.view.document.querySelector('ki-data-table');
  await expect
    .poll(() =>
      [...(dataTable?.shadowRoot?.querySelectorAll('ki-badge') ?? [])].map((badge) =>
        badge.getAttribute('tone'),
      ),
    )
    .toEqual(['success', 'info', 'success', 'danger']);
  const numeric = dataTable?.shadowRoot?.querySelector('tbody td[data-numeric]');
  expect(numeric && getComputedStyle(numeric).textAlign).toBe('end');
  expect(dataTable?.shadowRoot?.querySelector('tbody tr td:last-child')?.textContent).toContain(
    'ms',
  );
  await expect.element(grid.getByText('Onboarding mail')).not.toBeInTheDocument();
  await ui().getByRole('button', { name: 'Next page' }).click();
  await expect.element(grid.getByText('Onboarding mail')).toBeVisible();
  await grid.getByRole('button', { name: 'Tokens' }).click();
  await expect
    .element(grid.getByRole('columnheader', { name: 'Tokens' }))
    .toHaveAttribute('aria-sort', 'ascending');
  await expect.element(grid.getByText('2,240', { exact: true })).toBeVisible();
  await ui().getByRole('button', { name: 'Export' }).click();
  await expect.poll(host.actions).toMatchObject([{ action: 'export' }]);
});

it('S9 places source markers between claims in the lead and next step', async () => {
  const host = await start(390);
  const spec = populatedReport();
  const segments = [
    { text: 'Latency fell by 29%.', refs: ['runs'] },
    { text: ' Cache warm-up saved 80 ms.', refs: ['deploy'] },
  ];
  host.paint({
    ...spec,
    root: {
      ...spec.root,
      lead: { segments },
      // Each claim needs its own data tree.
      next: [{ segments: structuredClone(segments) }],
      sources: [
        { id: 'runs', title: 'Run history', snippet: 'Latency fell by 29%.' },
        { id: 'deploy', title: 'Deploy log', snippet: 'Cache warm-up saved 80 ms.' },
      ],
    },
  });
  const first = ui().getByRole('button', { name: 'Source 1: Run history' }).first();
  const second = ui().getByRole('button', { name: 'Source 2: Deploy log' }).first();
  await expect.element(first).toBeVisible();
  await expect.element(second).toBeVisible();
  const article = host.view.document.querySelector('article');
  const claims = [article?.querySelector(':scope > p'), article?.querySelector('ol > li > p')];
  expect(
    claims.map((claim) =>
      [...(claim?.childNodes ?? [])].map((child) =>
        child.nodeType === Node.TEXT_NODE ? child.textContent : child.nodeName,
      ),
    ),
  ).toEqual(Array(2).fill([segments[0]?.text, 'KI-CITATION', segments[1]?.text, 'KI-CITATION']));
  await second.click();
  await expectFocused(ui().getByRole('group', { name: 'Deploy log' }));
  expect(await commands.scanBlockAccessibility(frameName)).toEqual([]);
});

const pageModes = (['onmars', 'material3'] as const).flatMap((theme) =>
  (['light', 'dark'] as const).flatMap((scheme) =>
    [1200, 760, 390].map((width) => ({ theme, scheme, width })),
  ),
);

it.each(pageModes)(
  'S8 S10 composes Dashboard and Report at $width px in $theme $scheme',
  async ({ theme, scheme, width }) => {
    const host = await start(width, scheme);
    const doc = host.view.document;
    applyBlockTheme(host.view, theme, scheme);
    host.paint(populatedDashboard());
    await expect.element(ui().getByRole('heading', { name: 'Runs by day' })).toBeVisible();
    await expect.element(ui().getByRole('heading', { name: 'Top tools' })).toBeVisible();
    const [main, ranking] = doc.querySelectorAll('ki-chart');
    const card = main?.shadowRoot?.querySelector('[part="card"]');
    const svg = main?.shadowRoot?.querySelector('svg');
    const row = ranking?.shadowRoot?.querySelector('.ranked-row');
    const fill = row?.querySelector('.ranked-fill');
    if (!main || !ranking || !card || !svg || !row || !fill) {
      throw new Error('Missing dashboard chart content');
    }
    expect(main.parentElement?.getAttribute('data-ki-block-layout')).toBe('plots');
    expect(getComputedStyle(card).borderTopWidth).toBe(theme === 'material3' ? '0px' : '1px');
    expect(svg.getBoundingClientRect().height).toBeCloseTo(150);
    expect(fill.getBoundingClientRect().height).toBeCloseTo(row.getBoundingClientRect().height);
    expect(row.querySelector('.ranked-label')?.textContent).toBe('search_docs');
    expect(Number(getComputedStyle(fill).opacity)).toBeLessThan(0.5);
    expect(ranking.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      main.getBoundingClientRect().top,
    );
    const dashboard = doc.querySelector('main');
    if (!dashboard) throw new Error('Missing dashboard surface');
    const wide = dashboard.getBoundingClientRect().width >= 760;
    if (!wide) {
      expect(ranking.getBoundingClientRect().top).toBeGreaterThan(
        main.getBoundingClientRect().bottom,
      );
    } else {
      expect(ranking.getBoundingClientRect().top).toBeCloseTo(main.getBoundingClientRect().top);
    }
    const exportButton = doc.querySelector('ki-button > ki-icon[slot="start"]');
    expect(exportButton?.getAttribute('name')).toBe('download');
    const chartHeading = main.shadowRoot?.querySelector('[part="heading"]');
    const neutral = ranking.shadowRoot?.querySelector('.ranked-row:not(.highlighted) .ranked-fill');
    if (!chartHeading || !neutral) throw new Error('Missing chart presentation');
    expect(getComputedStyle(chartHeading).fontWeight).toBe('700');
    expect(getComputedStyle(chartHeading).fontSize).toBe('18px');
    expect(getComputedStyle(fill).backgroundColor).not.toBe(
      getComputedStyle(neutral).backgroundColor,
    );
    expect(doc.documentElement.scrollWidth).toBeLessThanOrEqual(width);
    if (wide) {
      const header = doc.querySelector('ki-page-header');
      const detail = header?.shadowRoot?.querySelector('[part="description"]');
      const actions = header?.shadowRoot?.querySelector('[part="actions"]');
      if (!detail || !actions) throw new Error('Missing header controls');
      expect(actions.getBoundingClientRect().bottom).toBeCloseTo(
        detail.getBoundingClientRect().bottom,
      );
    }

    host.paint(populatedReport());
    await expect.element(ui().getByRole('article', { name: 'Platform health' })).toBeVisible();
    await expect.element(ui().getByRole('heading', { name: 'Latency fell' })).toBeVisible();
    const stats = [...doc.querySelectorAll('article ki-stat')];
    expect(stats).toHaveLength(3);
    const boxes = stats.map((stat) => stat.parentElement?.getBoundingClientRect());
    expect(boxes.map((box) => box?.top)).toEqual(Array(3).fill(boxes[0]?.top));
    await expect
      .poll(() =>
        stats.map((stat) => {
          const card = stat.shadowRoot?.querySelector('[part="card"]');
          return card && getComputedStyle(card).borderTopWidth;
        }),
      )
      .toEqual(['0px', '0px', '0px']);
    const kicker = doc.querySelector('article > [data-ki-block-layout="bar"]');
    const nextHeading = doc.querySelector('article > h2');
    const nextList = doc.querySelector('article > ol');
    if (!kicker || !nextHeading || !nextList) throw new Error('Missing report reading content');
    expect(getComputedStyle(kicker).fontSize).toBe('12px');
    expect(getComputedStyle(nextHeading).fontSize).toBe(theme === 'material3' ? '16px' : '15px');
    expect(getComputedStyle(nextList).paddingInlineStart).toBe('20px');
    const chart = doc.querySelector('article ki-chart');
    const inner = chart?.shadowRoot?.querySelector('[part="card"]');
    if (!chart || !inner) throw new Error('Missing report chart');
    expect(getComputedStyle(inner).paddingInlineStart).toBe('0px');
    expect(getComputedStyle(inner).borderTopWidth).toBe('0px');
    const action = ui().getByRole('button', { name: 'View data' });
    await expect.element(action).toBeVisible();
    const icon = action.element().querySelector('ki-icon');
    expect(icon && Reflect.get(icon, 'name')).toBe('table');
    await expect
      .poll(() => icon?.shadowRoot?.querySelector('svg')?.children.length)
      .toBeGreaterThan(0);
    expect(doc.documentElement.scrollWidth).toBeLessThanOrEqual(width);
  },
);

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

it.each(pageModes)(
  'S9 S10 frames the agent pages at $width px in $theme $scheme',
  async ({ width, theme, scheme }) => {
    const host = await start(width, scheme);
    applyBlockTheme(host.view, theme, scheme);
    const welcome = example('chat-welcome');
    host.paint({
      ...welcome,
      root: {
        ...welcome.root,
        starters: [
          { title: 'Chart recent failures', description: 'From the runs table' },
          { title: 'Build a ticket triage app', description: 'Search, filters and detail' },
          { title: 'Draft the release notes', description: 'From merged changes' },
          { title: 'Make the build green', description: 'Read and fix failing tests' },
        ],
        history: {
          ...(welcome.root['history'] as object),
          current: 'weekly',
          items: [
            { id: 'weekly', title: 'Weekly report from the runs table', updated: 1795900000000 },
            { id: 'new', title: 'New chat', updated: 1795900000001 },
            { id: 'fix', title: 'Fix pagination arrows', updated: 1795813600000 },
            { id: 'mcp', title: 'MCP elicitation forms', updated: 1795813600001 },
          ],
        },
      },
    });
    const prompt = ui().getByRole('textbox', { name: 'Message' });
    await expectFocused(prompt);
    const doc = host.view.document;
    const history = ui().getByRole('navigation', { name: 'Chats' });
    const composer = () =>
      doc.querySelector('ki-prompt-input')?.getBoundingClientRect().width ?? Infinity;
    await expect.poll(composer).toBeLessThanOrEqual(480);
    const caution = doc.querySelector('[data-ki-block-layout="welcome-content"] > p');
    expect(caution && host.view.getComputedStyle(caution).fontSize).toBe('12px');
    if (width >= 760) {
      await expect.element(history).toBeVisible();
      const nav = () =>
        doc.querySelector('ki-app-shell')?.shadowRoot?.querySelector('[part="navigation"]');
      await expect.poll(() => nav()?.getBoundingClientRect().width).toBeCloseTo(192, 0);
      expect(nav()?.getBoundingClientRect().height).toBeGreaterThanOrEqual(398);
      const title = doc
        .querySelector('ki-conversation-list')
        ?.shadowRoot?.querySelector('[part="title"]');
      expect(title && host.view.getComputedStyle(title).textOverflow).toBe('ellipsis');
      expect(title && host.view.getComputedStyle(title).whiteSpace).toBe('nowrap');
      const open = doc
        .querySelector('ki-conversation-list')
        ?.shadowRoot?.querySelector('[part="open"]');
      expect(open?.getBoundingClientRect().height).toBeGreaterThanOrEqual(36);
      expect(open && host.view.getComputedStyle(open).fontWeight).toBe('500');
    } else {
      await expect.element(ui().getByRole('button', { name: 'Chats' })).toBeVisible();
      await expect.element(history).not.toBeInTheDocument();
    }
    const workspace = example('agent-workspace');
    host.paint({
      ...workspace,
      actions: [...workspace.actions, 'pin', 'dismiss', 'version'],
      root: {
        ...workspace.root,
        conversation: {
          label: 'Conversation',
          messages: [
            { key: 'ask', role: 'user', text: 'Why did failures jump this week? Chart it.' },
            { key: 'query', role: 'event', text: 'Queried runs · 7 days', iconName: 'database' },
            {
              key: 'result',
              role: 'assistant',
              text: 'Failures doubled on Thursday, right after the deploy.',
            },
          ],
        },
        artifact: {
          ...(workspace.root['artifact'] as object),
          version: 2,
          versions: 3,
          changeVersion: 'version',
          chart: {
            type: 'bar',
            title: 'Failures by day',
            description: 'Thursday had 52 failures.',
            highlight: 'Thu',
            data: {
              rows: [
                { label: 'Mon', value: 21 },
                { label: 'Tue', value: 18 },
                { label: 'Wed', value: 24 },
                { label: 'Thu', value: 52 },
                { label: 'Fri', value: 47 },
                { label: 'Sat', value: 12 },
                { label: 'Sun', value: 9 },
              ],
            },
          },
          subtitle: 'Chart · from the runs table',
          pin: { label: 'Add to dashboard', action: 'pin' },
          dismiss: { label: 'Close', action: 'dismiss' },
        },
      },
    });
    await expect
      .element(ui().getByRole('heading', { name: 'Run analysis', level: 1 }))
      .toBeInTheDocument();
    await prompt.fill('Unfinished follow-up');
    if (width < 760) await ui().getByRole('button', { name: 'Open artifact', exact: true }).click();
    const artifact = ui().getByRole('region', { name: 'Failed runs', exact: true });
    await expect.element(artifact).toBeVisible();
    const pin = ui().getByRole('button', { name: 'Add to dashboard', exact: true });
    const download = ui().getByRole('button', { name: 'Download', exact: true });
    const dismiss = ui().getByRole('button', { name: 'Close', exact: true });
    await expect.element(pin).toBeVisible();
    await expect.element(download).toBeVisible();
    await expect.element(dismiss).toBeVisible();
    // The chart's public card part is inset without a second outline.
    const visibleChart = () =>
      [...doc.querySelectorAll('ki-chart')].find((item) => item.checkVisibility());
    await expect
      .poll(() => visibleChart()?.shadowRoot?.querySelector('svg')?.getBoundingClientRect().height)
      .toBe(150);
    const card = visibleChart()?.shadowRoot?.querySelector('[part="card"]');
    expect(card && host.view.getComputedStyle(card).borderInlineStartWidth).toBe('0px');
    const chartHeading = visibleChart()?.shadowRoot?.querySelector('[part=heading]');
    expect(chartHeading?.getBoundingClientRect().height).toBeLessThanOrEqual(1);
    await expect
      .element(ui().getByRole('heading', { name: 'Failures by day' }))
      .toBeInTheDocument();
    // The accessible-description matcher evaluates regular expressions in the element's frame.
    await expect
      .element(ui().getByRole('group', { name: 'Failures by day' }))
      .toHaveAccessibleDescription(
        'Thursday had 52 failures. Use the arrow keys to inspect values. Press Enter to select a value.',
      );
    if (width === 1200) {
      expect(artifact.element().getBoundingClientRect().height).toBeLessThan(300);
      expect(pin.element().getBoundingClientRect().top).toBeCloseTo(
        download.element().getBoundingClientRect().top,
        0,
      );
      expect(dismiss.element().getBoundingClientRect().top).toBeCloseTo(
        download.element().getBoundingClientRect().top,
        0,
      );
    }
    await pin.click();
    await expect
      .poll(host.actions)
      .toMatchObject([
        { action: 'pin', data: { size: 'sm', type: 'button', variant: 'quaternary' } },
      ]);
    await dismiss.click();
    await expect.poll(host.actions).toMatchObject([{ action: 'pin' }, { action: 'dismiss' }]);
    await expect.element(artifact).not.toBeInTheDocument();
    await expectFocused(prompt);
    const root = { ...workspace.root };
    delete root['artifact'];
    host.reply({ ...workspace, root });
    await expect.poll(() => doc.querySelector('ki-artifact')).toBeNull();
    await expect.element(prompt).toHaveValue('Unfinished follow-up');
    await expectFocused(prompt);
  },
);

it('S11 renders a named sandboxed HTML preview and event metadata', async () => {
  const host = await start();
  const spec = example('agent-workspace');
  const artifact = { ...(spec.root['artifact'] as Record<string, unknown>) };
  delete artifact['chart'];
  // The preview body carries a script on purpose: the sandbox must not run it.
  host.paint({
    // nosemgrep: javascript.lang.security.audit.unknown-value-with-script-tag.unknown-value-with-script-tag
    ...spec,
    root: {
      // nosemgrep: javascript.lang.security.audit.unknown-value-with-script-tag.unknown-value-with-script-tag
      ...spec.root,
      conversation: {
        label: 'Conversation',
        messages: [{ key: 'query', role: 'event', text: 'Queried runs', iconName: 'database' }],
      },
      artifact: {
        ...artifact,
        kind: 'html',
        subtitle: 'From the runs table',
        body: '<p>Draft page</p><script>window.pwned=1</script>',
      },
    },
  });
  const doc = host.view.document;
  await expect
    .poll(
      () =>
        doc.querySelector('ki-artifact')?.shadowRoot?.querySelector('[part=header]')?.textContent,
    )
    .toContain('From the runs table');
  await expect
    .poll(() =>
      doc
        .querySelector('ki-message')
        ?.shadowRoot?.querySelector('ki-icon')
        ?.shadowRoot?.querySelector('svg'),
    )
    .toBeTruthy();
  const icon = doc.querySelector('ki-message')?.shadowRoot?.querySelector('ki-icon');
  expect(icon && Reflect.get(icon, 'name')).toBe('database');
  const frame = () => doc.querySelector('ki-artifact')?.shadowRoot?.querySelector('iframe');
  await expect.poll(() => frame()?.getAttribute('sandbox')).toBe('');
  expect(frame()?.srcdoc).toContain("default-src 'none'");
  expect(frame()?.srcdoc).toContain('<p>Draft page</p>');
});
