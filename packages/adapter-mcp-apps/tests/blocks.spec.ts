// @spec:256-catalog-blocks
// @spec:257-states-and-settings-blocks
// @spec:165-mcp-apps-subset-documents
import { getBlock, listBlocks } from '@kimen/catalog';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { createSurfaceBridge, defineKimenSurface } from '../src/index.js';
import { initializeResult, toolResult } from './spec-messages.js';

beforeEach(() => {
  vi.stubGlobal(
    Symbol.for('kimen.icon-registry.v1'),
    new Map(listBlocks().flatMap(({ icons }) => icons.map((icon) => [icon, '<path />'] as const))),
  );
});
afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

function control(surface: Element, selector: string): HTMLElement {
  const match = surface.querySelector<HTMLElement>(selector);
  if (match === null) throw new Error(`Missing ${selector}`);
  return match;
}

function connect(surface: Element) {
  const send = vi.fn();
  const bridge = createSurfaceBridge({ send, surface });
  bridge.start();
  bridge.receive(initializeResult(1));
  return { bridge, send };
}

it('adopts block styles only in the shadow root receiving the committed paint', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const shadow = host.attachShadow({ mode: 'open' });
  const surface = document.createElement('div');
  shadow.append(surface);
  const before = [...document.adoptedStyleSheets];
  const { bridge } = connect(surface);
  expect(bridge.receive(toolResult(getBlock('states')?.example)).ok).toBe(true);
  expect(shadow.adoptedStyleSheets).toHaveLength(1);
  expect(document.adoptedStyleSheets).toEqual(before);
  expect(shadow.adoptedStyleSheets[0]?.cssRules[0]?.cssText).toContain('data-ki-block-surface');
  expect(bridge.receive(toolResult(getBlock('states')?.example)).ok).toBe(true);
  expect(shadow.adoptedStyleSheets).toHaveLength(1);
});

it('S3 closes on a denial while relaying it without a host repaint', () => {
  const surface = document.createElement('div');
  document.body.append(surface);
  const { bridge, send } = connect(surface);
  expect(bridge.receive(toolResult(getBlock('settings')?.example)).ok).toBe(true);
  const confirmation = control(surface, 'ki-confirmation');
  const dialog = control(surface, 'ki-dialog');
  const close = vi.fn();
  Object.assign(dialog, { close });
  confirmation.dispatchEvent(new CustomEvent('ki-deny', { bubbles: true }));
  expect(send.mock.lastCall?.[0]).toMatchObject({
    method: 'tools/call',
    params: { arguments: { action: 'workspace.keep' } },
  });
  expect(close).toHaveBeenCalledOnce();
});

it.each(['groups', 'group'])(
  'S5 focuses the returned Settings group from %s and restores the originating destination on Back',
  async (initialView) => {
    const surface = document.createElement('div');
    document.body.append(surface);
    const { bridge } = connect(surface);
    const settings = getBlock('settings')?.example;
    if (settings === undefined) throw new Error('Missing Settings example');
    const show = (view: string, current: string) =>
      bridge.receive(toolResult({ ...settings, root: { ...settings.root, current, view } }));
    expect(show(initialView, 'general').ok).toBe(true);
    const members = control(surface, 'nav ki-button[value="members"]');
    members.tabIndex = 0;
    members.focus();
    members.click();
    expect(show('group', 'members').ok).toBe(true);
    const heading = surface.querySelector('[data-ki-block-layout="settings-content"] > h2');
    await expect.poll(() => document.activeElement).toBe(heading);
    const back = control(surface, '[data-ki-block-layout="settings-back"] ki-button');
    back.tabIndex = 0;
    back.focus();
    back.click();
    expect(show('groups', 'general').ok).toBe(true);
    const restored = control(surface, 'nav ki-button[value="members"]');
    restored.tabIndex = 0;
    await expect.poll(() => document.activeElement).toBe(restored);
  },
);

it('carries a user-resized List Detail split into a full filter response', async () => {
  const surface = document.createElement('div');
  document.body.append(surface);
  const { bridge } = connect(surface);
  const spec = getBlock('list-detail')?.example;
  if (spec === undefined) throw new Error('Missing List Detail example');
  expect(bridge.receive(toolResult(spec)).ok).toBe(true);
  const split = control(surface, 'ki-split-panel');
  split.setAttribute('position', '55');
  split.dispatchEvent(
    new CustomEvent('ki-resize', {
      detail: { position: 55, collapsed: false },
    }),
  );
  // The actual upgraded filter and selection are exercised in the browser suite.
  const input = document.createElement('input');
  control(surface, 'ki-filter-bar').attachShadow({ mode: 'open' }).append(input);
  input.focus();
  expect(bridge.receive(toolResult(spec)).ok).toBe(true);
  await expect.poll(() => control(surface, 'ki-split-panel').getAttribute('position')).toBe('55');
});

it('carries an open Workspace dialog into a full artifact response', async () => {
  const surface = document.createElement('div');
  document.body.append(surface);
  const { bridge } = connect(surface);
  const spec = getBlock('agent-workspace')?.example;
  if (spec === undefined) throw new Error('Missing Agent Workspace example');
  expect(bridge.receive(toolResult(spec)).ok).toBe(true);
  control(surface, 'ki-dialog').setAttribute('open', '');
  expect(bridge.receive(toolResult(spec)).ok).toBe(true);
  await expect.poll(() => control(surface, 'ki-dialog').hasAttribute('open')).toBe(true);
});

it('S8 gives the stock server and View the same verdict for a block without an ID', () => {
  const example = getBlock('states')?.example;
  if (example === undefined) throw new Error('Missing States example');
  const root = { ...example.root };
  Reflect.deleteProperty(root, 'id');
  const spec = { ...example, root };
  const { bridge } = connect(document.createElement('div'));
  expect(bridge.receive(toolResult(spec)).ok).toBe(false);
  expect(defineKimenSurface().validate(spec).ok).toBe(false);
});
