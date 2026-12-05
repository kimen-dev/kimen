// @spec:312-consumer-mcp-apps-catalog
import { catalogData, createCatalog, type Catalog } from '@kimen/catalog';
import { describe, expect, it } from 'vitest';

import { createSurfaceBridge } from '../src/bridge.js';
import { initializeResult, toolResult } from './spec-messages.js';

const tag = 'example-status';
const attributeWrites = new WeakMap<Element, string[]>();

class ExampleStatus extends HTMLElement {
  static observedAttributes = ['destination', 'label'];

  attributeChangedCallback(name: string, _previous: string | null, value: string | null): void {
    const writes = attributeWrites.get(this) ?? [];
    writes.push(`${name}=${value ?? ''}`);
    attributeWrites.set(this, writes);
  }
}

customElements.define(tag, ExampleStatus);
const registered = createCatalog({
  components: {
    [tag]: {
      description: 'Shows a delivery status.',
      events: {},
      props: {
        destination: { description: 'Delivery information.', format: 'url', type: 'string' },
        label: { description: 'Delivery status.', type: 'string' },
      },
      slots: { '': 'Extra details.' },
      tag,
      whenNotToUse: 'Use plain text for paragraphs.',
      whenToUse: 'Show the latest order status.',
    },
  },
});
if (!registered.ok) throw new Error(JSON.stringify(registered.issues));
const catalog = registered.catalog;
const origin = 'https://docs.example';
const status = (label: string, destination = `${origin}/order`) => ({
  root: { component: tag, id: 'status', props: { destination, label } },
  version: 1,
});

const connect = (options = { catalog, allowedUrlOrigins: [origin], closedTree: true }) => {
  const surface = document.createElement('div');
  const bridge = createSurfaceBridge({ ...options, send: () => undefined, surface });
  bridge.start();
  bridge.receive(initializeResult(1));
  return { bridge, surface };
};

describe('consumer MCP Apps catalog', () => {
  it('S2 refuses an unoffered tag and keeps the accepted element attached', () => {
    const { bridge, surface } = connect();
    expect(bridge.receive(toolResult(status('Ready'))).ok).toBe(true);
    const previous = surface.querySelector(tag);
    expect(previous?.getAttribute('label')).toBe('Ready');

    const rejected = bridge.receive(toolResult({ root: { component: 'ki-badge' }, version: 1 }));
    expect(rejected).toMatchObject({
      ok: false,
      refusals: [expect.objectContaining({ reason: 'unknown-component' })],
    });
    expect(surface.querySelector(tag)).toBe(previous);
  });

  it('S3 applies a valid consumer update without replacing the element', () => {
    const { bridge, surface } = connect();
    expect(bridge.receive(toolResult(status('Ready'))).ok).toBe(true);
    const previous = surface.querySelector(tag);
    expect(
      bridge.receive(
        toolResult(status('Shipped'), 'Shipped', {
          baseRevision: 1,
          batch: { ops: [{ id: 'status', op: 'set', props: { label: 'Shipped' } }] },
        }),
      ).ok,
    ).toBe(true);
    expect(surface.querySelector(tag)).toBe(previous);
    expect(previous?.getAttribute('label')).toBe('Shipped');
  });

  it('S4 refuses a disallowed URL in both complete results and live batches', () => {
    const { bridge, surface } = connect();
    expect(bridge.receive(toolResult(status('Ready'))).ok).toBe(true);
    const previous = surface.querySelector(tag);
    const outside = 'https://outside.example/order';
    expect(bridge.receive(toolResult(status('Shipped', outside)))).toMatchObject({
      ok: false,
      refusals: [expect.objectContaining({ reason: 'url-origin' })],
    });

    expect(
      bridge.receive(
        toolResult(status('Shipped'), 'Shipped', {
          baseRevision: 1,
          batch: { ops: [{ id: 'status', op: 'set', props: { destination: outside } }] },
        }),
      ),
    ).toMatchObject({
      ok: false,
      refusals: [expect.objectContaining({ reason: 'url-origin' })],
    });
    expect(surface.querySelector(tag)).toBe(previous);
    expect(previous?.getAttribute('destination')).toBe(`${origin}/order`);
    expect(previous?.getAttribute('label')).toBe('Ready');

    expect(
      bridge.receive(
        toolResult(status('Shipped'), 'Shipped', {
          baseRevision: 1,
          batch: { ops: [{ id: 'status', op: 'set', props: { label: 'Shipped' } }] },
        }),
      ).ok,
    ).toBe(true);
    expect(surface.querySelector(tag)).toBe(previous);
    expect(previous?.getAttribute('label')).toBe('Shipped');
  });

  it.each([
    {
      prop: 'destination',
      invalid: 'https://outside.example/order',
      valid: `${origin}/order`,
      reason: 'url-origin',
    },
    { prop: 'label', invalid: 42, valid: 'Ready', reason: 'invalid-prop-type' },
  ])(
    'S4 never sends an invalid $prop to a component when a later write repairs it',
    ({ prop, invalid, valid, reason }) => {
      const { bridge, surface } = connect();
      expect(bridge.receive(toolResult(status('Ready'))).ok).toBe(true);
      const previous = surface.querySelector(tag);
      if (!previous) throw new Error('Missing consumer status');

      const observed = attributeWrites.get(previous);
      expect(observed).toContain(`${prop}=${valid}`);
      if (observed === undefined) throw new Error('Missing attribute callbacks');
      observed.length = 0;
      const answer = bridge.receive(
        toolResult(status('Ready'), 'Ready', {
          baseRevision: 1,
          batch: {
            ops: [
              { id: 'status', op: 'set', props: { [prop]: invalid } },
              { id: 'status', op: 'set', props: { [prop]: valid } },
            ],
          },
        }),
      );
      expect(observed).toEqual([]);
      expect(answer.ok).toBe(false);
      expect(answer.refusals[0]?.reason).toBe(reason);
      expect(surface.querySelector(tag)).toBe(previous);
      expect(previous.getAttribute(prop)).toBe(valid);
    },
  );

  it('S4 copies origin policy and uses closed-tree policy on live inserts', () => {
    const origins = [origin];
    const nativeCatalog: Catalog = {
      ...catalog,
      components: { ...catalog.components, div: catalogData.components.div },
    };
    const { bridge, surface } = connect({
      catalog: nativeCatalog,
      allowedUrlOrigins: origins,
      closedTree: true,
    });
    origins.push('https://outside.example');
    expect(bridge.receive(toolResult(status('Ready'))).ok).toBe(true);
    expect(bridge.receive(toolResult(status('Ready', 'https://outside.example/order'))).ok).toBe(
      false,
    );
    const previous = surface.querySelector(tag);
    const child = { component: 'div', id: 'native' };
    const rejected = bridge.receive(
      toolResult(status('Ready'), 'Ready', {
        baseRevision: 1,
        batch: { ops: [{ node: child, op: 'insert', parent: 'status' }] },
      }),
    );
    expect(rejected.ok).toBe(false);
    expect(rejected.refusals.some(({ reason }) => reason === 'native-primitive-not-allowed')).toBe(
      true,
    );
    expect(surface.querySelector(tag)).toBe(previous);
    expect(surface.querySelector('#native')).toBeNull();
  });

  it('S6 refuses a changed built-in contract before accepting any result', () => {
    const badge = catalogData.components['ki-badge'];
    const patched = {
      ...catalog,
      components: {
        ...catalog.components,
        'ki-badge': {
          ...badge,
          props: { ...badge.props, fake: { description: 'Extra', type: 'boolean' as const } },
        },
      },
    };
    expect(() =>
      connect({ catalog: patched, allowedUrlOrigins: [origin], closedTree: true }),
    ).toThrow(/ki-badge/);
  });
});
