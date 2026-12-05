// @spec:312-consumer-mcp-apps-catalog
import { expect, it } from 'vitest';

import { createSurfaceBridge } from '../src/bridge.js';
import { initializeResult, toolResult } from './spec-messages.js';

const spec = (label: string) => ({
  root: { component: 'ki-badge', id: 'status', slots: { '': [label] } },
  version: 1,
});

it.each([
  { baseRevision: 1 },
  { baseRevision: 0 },
  { baseRevision: 1, batch: { ops: [{ op: 'set', id: 'status' }] } },
  { baseRevision: 0, batch: { ops: [{ op: 'set', id: 'status' }] } },
  { baseRevision: 0, batch: { ops: null } },
  { baseRevision: 1, batch: { ops: [] }, unexpected: true },
])('S7 keeps DOM identity and revision on malformed updates (%j)', (update) => {
  const surface = document.createElement('div');
  const bridge = createSurfaceBridge({ closedTree: true, send: () => undefined, surface });
  bridge.start();
  bridge.receive(initializeResult(1));
  expect(bridge.receive(toolResult(spec('Ready'))).ok).toBe(true);
  const original = surface.querySelector('ki-badge');

  expect(bridge.receive(toolResult(spec('Should not paint'), 'Ready', update)).ok).toBe(false);
  expect(surface.querySelector('ki-badge')).toBe(original);
  expect(original?.textContent).toBe('Ready');

  expect(
    bridge.receive(
      toolResult(spec('Shipped'), 'Shipped', {
        baseRevision: 1,
        batch: { ops: [{ op: 'text', id: 'status', text: 'Shipped' }] },
      }),
    ).ok,
  ).toBe(true);
  expect(surface.querySelector('ki-badge')).toBe(original);
  expect(original?.textContent).toBe('Shipped');
});
