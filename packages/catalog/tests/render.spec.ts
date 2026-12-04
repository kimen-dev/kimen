// @spec:028-guarded-renderer
// The guardrail as a security boundary: only catalog components render, only
// declared props and actions cross, no code path executes from spec data,
// budgets bound every render, and every rejection is observable inert data.
// The adversarial scenarios (S2, S3, S5-S9, S12, S13, S15, S16) are the
// evidence behind the guarded-renderer capability (FR-009).
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type ActionEvent,
  type Catalog,
  catalogData,
  createLiveSurface,
  createStreamingRenderer,
  DEFAULT_RENDER_BUDGETS,
  renderUiSpec,
  type UiSpec,
} from '../src/index.js';

import {
  allowedUrlOrigins,
  avatar,
  chartSpec,
  executableUrls,
  hostileMarkup,
  hostileTextSpec,
  internationalAvatarUrls,
  internationalOrigin,
  payAction,
  payButton,
  payVariant,
  streamChunk,
} from './fixtures/guarded-specs.js';

let surface: HTMLElement;

beforeEach(() => {
  document.body.replaceChildren();
  surface = document.createElement('div');
  document.body.appendChild(surface);
});

describe('renderUiSpec — only catalog components render', () => {
  it('S1 exposes the compiled row and channels of the shared chart fixture', () => {
    expect(renderUiSpec(chartSpec(), { surface }).ok).toBe(true);
    const chart = surface.querySelector('ki-chart');
    expect(chart).toMatchObject({
      data: { rows: [{ month: 'April', revenue: 52 }] },
      x: { field: 'month', type: 'nominal' },
      y: { field: 'revenue', type: 'quantitative' },
    });
  });

  it('S1 renders catalog components with their declared props', () => {
    const result = renderUiSpec(payButton(), { surface });
    expect(result.ok).toBe(true);
    const card = surface.querySelector('ki-card');
    const button = card?.querySelector('ki-button');
    expect(card).not.toBeNull();
    expect(button?.getAttribute('variant')).toBe(payVariant);
    expect(button?.textContent).toBe('Pay now');
  });

  it.each([
    [{}, '<ki-popover></ki-popover>'],
    [{ arrow: false }, '<ki-popover arrow="false"></ki-popover>'],
  ])('renders the Popover host for props %j', (props, markup) => {
    expect(
      renderUiSpec({ version: 1, root: { component: 'ki-popover', props } }, { surface }).ok,
    ).toBe(true);
    expect(surface.innerHTML).toBe(markup);
  });

  it.each(['script', 'iframe', 'ki-not-in-catalog'])(
    'S2 never renders a component type "%s" outside the catalog',
    (type) => {
      const result = renderUiSpec({ version: 1, root: { component: type } }, { surface });
      expect(result.ok).toBe(false);
      expect(surface.childNodes).toHaveLength(0);
      const diagnostic = result.diagnostics[0];
      expect(diagnostic?.rule).toBe('unknown-component');
      expect(diagnostic?.value).toBe(type);
      expect(diagnostic?.message).toContain(type);
    },
  );
});

describe('renderUiSpec — only declared props and actions pass', () => {
  it('S3 rejects an undeclared prop fail-closed naming it', () => {
    const result = renderUiSpec(
      { version: 1, root: { component: 'ki-button', props: { onclick: 'alert(1)' } } },
      { surface },
    );
    expect(result.ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
    const diagnostic = result.diagnostics[0];
    expect(diagnostic?.rule).toBe('unknown-prop');
    expect(diagnostic?.message).toContain('onclick');
  });

  it('S3 fails closed on an event-handler prop declared by a hand-built catalog, never executing it', () => {
    // `Catalog` is a structural interface: a catalog that never crossed
    // createCatalog (e.g. hand-built) could declare an on* prop. The renderer
    // guard is the last line of defence — the prop must be rejected before any
    // setAttribute call can compile it into a live inline handler.
    const hostileCatalog = {
      catalogSchemaVersion: catalogData.catalogSchemaVersion,
      components: {
        'x-evil': {
          description: 'hostile',
          events: {},
          props: { onclick: { description: 'hostile', type: 'string' } },
          slots: {},
          tag: 'x-evil',
          whenNotToUse: 'never',
          whenToUse: 'never',
        },
      },
    } as unknown as Catalog;
    let executed = false;
    (globalThis as unknown as Record<string, unknown>)['__kiPwn'] = () => {
      executed = true;
    };
    try {
      const result = renderUiSpec(
        { root: { component: 'x-evil', props: { onclick: 'globalThis.__kiPwn()' } }, version: 1 },
        { catalog: hostileCatalog, surface },
      );
      expect(result.ok).toBe(false);
      expect(surface.childNodes).toHaveLength(0);
      expect(result.diagnostics.some((d) => d.rule === 'forbidden-prop-name')).toBe(true);
      surface.querySelector('x-evil')?.dispatchEvent(new Event('click'));
      expect(executed).toBe(false);
    } finally {
      delete (globalThis as unknown as Record<string, unknown>)['__kiPwn'];
    }
  });

  it('S4 dispatches only the declared action, once, with the data payload', () => {
    const onAction = vi.fn<(event: ActionEvent) => void>();
    renderUiSpec(payButton(), { surface, onAction });
    const button = surface.querySelector('ki-button');
    button?.dispatchEvent(new Event('click', { bubbles: true }));
    expect(onAction).toHaveBeenCalledTimes(1);
    const event = onAction.mock.calls[0]?.[0];
    expect(event).toEqual(payAction);
  });

  it('S4 dispatches only the innermost action when action-bound nodes nest', () => {
    const onAction = vi.fn<(event: ActionEvent) => void>();
    renderUiSpec(
      {
        version: 1,
        actions: ['card-action', 'button-action'],
        root: {
          component: 'ki-card',
          action: 'card-action',
          slots: {
            '': [{ component: 'ki-button', action: 'button-action', slots: { '': ['Go'] } }],
          },
        },
      },
      { surface, onAction },
    );
    surface
      .querySelector('ki-button')
      ?.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction.mock.calls[0]?.[0]?.action).toBe('button-action');
  });

  it('S4 neutralizes a form-submitting default on an action-bound button', () => {
    const form = document.createElement('form');
    const onSubmit = vi.fn((event: Event) => {
      event.preventDefault();
    });
    form.addEventListener('submit', onSubmit);
    surface.appendChild(form);
    renderUiSpec(payButton(), { surface: form, onAction: vi.fn() });
    // ki-button's documented default type is "submit"; the renderer pins an
    // action-bound button to type="button" so no native submission runs.
    expect(form.querySelector('ki-button')?.getAttribute('type')).toBe('button');
    form.querySelector('ki-button')?.dispatchEvent(new Event('click', { bubbles: true }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('re-render replaces prior content only after validation succeeds', () => {
    renderUiSpec(payButton(), { surface });
    expect(surface.querySelectorAll('ki-card')).toHaveLength(1);
    // A valid re-render swaps the tree, never duplicates it.
    renderUiSpec(payButton(), { surface });
    expect(surface.querySelectorAll('ki-card')).toHaveLength(1);
    // A rejected re-render leaves the previous content intact.
    const rejected = renderUiSpec({ version: 1, root: { component: 'iframe' } }, { surface });
    expect(rejected.ok).toBe(false);
    expect(surface.querySelectorAll('ki-card')).toHaveLength(1);
  });

  it('S5 rejects a binding to an event the catalog does not declare', () => {
    // An invented component event surfaces as an undeclared prop on the node
    // (the neutral format has no free event-handler channel): rejected
    // naming it, exactly like S3.
    const result = renderUiSpec(
      { version: 1, root: { component: 'ki-button', props: { onPwn: 'submit-order' } } },
      { surface },
    );
    expect(result.ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
    expect(result.diagnostics[0]?.message).toContain('onPwn');
  });
});

describe('renderUiSpec — no code-execution path from spec data', () => {
  it('S6 renders markup inside spec text as inert text', () => {
    const result = renderUiSpec(hostileTextSpec, { surface });
    expect(result.ok).toBe(true);
    const alert = surface.querySelector('ki-alert');
    expect(alert?.querySelector('img')).toBeNull();
    expect(alert?.textContent).toBe(hostileMarkup);
  });

  it.each(executableUrls)(
    'S7 rejects the executable URL value "%s" naming the prop and scheme',
    (value) => {
      const result = renderUiSpec({ version: 1, root: avatar(value) }, { surface });
      expect(result.ok).toBe(false);
      expect(surface.childNodes).toHaveLength(0);
      const diagnostic = result.diagnostics[0];
      expect(diagnostic?.rule).toBe('url-scheme');
      expect(diagnostic?.message).toContain('src');
      expect(diagnostic?.message).toContain(value.split(':')[0] ?? '');
    },
  );

  it('S7 accepts http, https and relative URL references', () => {
    for (const src of ['https://cdn.example/a.png', 'http://example/a.png', '/local/a.png']) {
      surface.replaceChildren();
      const result = renderUiSpec(
        { version: 1, root: { component: 'ki-avatar', props: { src, label: 'A' } } },
        { surface },
      );
      expect(result.ok, src).toBe(true);
    }
  });

  it.each([
    ['props', '__proto__'],
    ['props', 'constructor'],
    ['props', 'prototype'],
  ])('S8 leaves the runtime untouched for a %s "%s" pollution key', (_object, key) => {
    const polluted = { polluted: undefined as unknown };
    const result = renderUiSpec(
      `{"version":1,"root":{"component":"ki-button","props":{${JSON.stringify(key)}:{"polluted":true}}}}`,
      { surface },
    );
    expect(result.ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
    expect(result.diagnostics[0]?.rule).toBe('forbidden-key');
    expect('polluted' in polluted ? polluted.polluted : undefined).toBeUndefined();
    expect({} as { polluted?: boolean }).not.toHaveProperty('polluted');
  });
});

describe('renderUiSpec — declared budgets bound every render', () => {
  const nested = (depth: number): UiSpec => {
    let node = { component: 'ki-card' } as Record<string, unknown>;
    for (let level = 1; level < depth; level += 1) {
      node = { component: 'ki-card', slots: { '': [node] } };
    }
    return { version: 1, root: node as UiSpec['root'] };
  };

  it('S9 rejects a spec one level beyond the depth budget before rendering', () => {
    const result = renderUiSpec(nested(5), { surface, budgets: { maxDepth: 4 } });
    expect(result.ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
    expect(result.diagnostics[0]?.rule).toBe('depth-budget');
  });

  it('S9 rejects a spec one node beyond the node-count budget', () => {
    const twoCards: UiSpec = {
      version: 1,
      root: { component: 'ki-card', slots: { '': [{ component: 'ki-badge' }] } },
    };
    const result = renderUiSpec(twoCards, { surface, budgets: { maxNodes: 1 } });
    expect(result.ok).toBe(false);
    expect(result.diagnostics[0]?.rule).toBe('node-count-budget');
  });

  it('S9 rejects a spec one byte beyond the payload-size budget', () => {
    const spec = payButton();
    const bytes = new TextEncoder().encode(JSON.stringify(spec)).length;
    const result = renderUiSpec(spec, { surface, budgets: { maxBytes: bytes - 1 } });
    expect(result.ok).toBe(false);
    expect(result.diagnostics[0]?.rule).toBe('size-budget');
  });

  it('S14 renders a spec exactly at every declared budget', () => {
    const spec = payButton();
    const bytes = new TextEncoder().encode(JSON.stringify(spec)).length;
    const result = renderUiSpec(spec, {
      surface,
      budgets: { maxBytes: bytes, maxDepth: 2, maxNodes: 2 },
    });
    expect(result.diagnostics).toEqual([]);
    expect(result.ok).toBe(true);
    expect(surface.querySelector('ki-button')).not.toBeNull();
  });
});

describe('renderUiSpec — observability and version skew', () => {
  it('S10 pinpoints the offending node with path, rule and inert value', () => {
    const result = renderUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-card',
          slots: {
            '': [{ component: 'ki-badge' }, { component: 'ki-badge' }, { component: 'iframe' }],
          },
        },
      },
      { surface },
    );
    expect(result.ok).toBe(false);
    const diagnostic = result.diagnostics[0];
    expect(diagnostic?.path).toContain('[2]');
    expect(diagnostic?.rule).toBe('unknown-component');
    expect(diagnostic?.value).toBe('iframe');
  });

  it('S13 rejects an unsupported catalog schema version naming both versions', () => {
    const result = renderUiSpec(payButton(), { surface, catalogSchemaVersion: '99.0.0' });
    expect(result.ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
    const diagnostic = result.diagnostics[0];
    expect(diagnostic?.rule).toBe('unsupported-version');
    expect(diagnostic?.message).toContain('99.0.0');
    expect(diagnostic?.value).toBe('99.0.0');
  });

  it('S13 reads the catalog schema version the agent declares in the spec document', () => {
    // The neutral format is strict, so a declared version travels as a
    // top-level field the renderer reads and strips before validation.
    const unsupported = renderUiSpec(
      { catalogSchemaVersion: '99.0.0', version: 1, root: { component: 'ki-card' } },
      { surface },
    );
    expect(unsupported.ok).toBe(false);
    expect(unsupported.diagnostics[0]?.rule).toBe('unsupported-version');

    const supported = renderUiSpec(
      { catalogSchemaVersion: '1.0.0', version: 1, root: { component: 'ki-card' } },
      { surface },
    );
    expect(supported.ok).toBe(true);
    expect(surface.querySelector('ki-card')).not.toBeNull();
  });

  it('S10 preserves the offending value for a wrong-typed prop', () => {
    const result = renderUiSpec(
      { version: 1, root: { component: 'ki-button', props: { disabled: 'false' } } },
      { surface },
    );
    expect(result.ok).toBe(false);
    const diagnostic = result.diagnostics[0];
    expect(diagnostic?.rule).toBe('invalid-prop-type');
    expect(diagnostic?.value).toBe('false');
  });

  it('S16 keeps a hostile offending value inert inside its diagnostic', () => {
    const hostile = '<img src=x onerror=alert(1)>';
    const result = renderUiSpec(
      { version: 1, root: { component: 'ki-avatar', props: { src: `javascript:${hostile}` } } },
      { surface },
    );
    expect(result.ok).toBe(false);
    // The diagnostic value is data; a host that renders it via textContent
    // shows literal text and requests no image.
    const display = document.createElement('output');
    display.textContent = result.diagnostics[0]?.value ?? '';
    surface.appendChild(display);
    expect(display.querySelector('img')).toBeNull();
    expect(display.textContent).toContain(hostile);
  });
});

describe('createStreamingRenderer — progressive rendering without weakening the boundary', () => {
  it('S11 attaches a validated node while the stream stays open', () => {
    const stream = createStreamingRenderer({ surface });
    const result = stream.push({ component: 'ki-card', slots: { '': ['Streaming'] } });
    expect(result.ok).toBe(true);
    expect(surface.querySelector('ki-card')?.textContent).toBe('Streaming');
    // The stream is still open — no close() was called.
  });

  it('S12 halts fail-closed on an invalid mid-stream node while validated content remains', () => {
    const stream = createStreamingRenderer({ surface });
    expect(stream.push({ component: 'ki-card', slots: { '': ['first'] } }).ok).toBe(true);
    const bad = stream.push({ component: 'script' });
    expect(bad.ok).toBe(false);
    expect(bad.diagnostics[0]?.rule).toBe('unknown-component');
    expect(surface.querySelectorAll('ki-card')).toHaveLength(1);
    expect(surface.querySelector('script')).toBeNull();
    // The stream is halted: a subsequent valid push never attaches (FR-008).
    const after = stream.push({ component: 'ki-badge' });
    expect(after.ok).toBe(false);
    expect(surface.querySelector('ki-badge')).toBeNull();
  });

  it('S13 halts a stream declaring an unsupported catalog schema version', () => {
    const stream = createStreamingRenderer({ surface, catalogSchemaVersion: '99.0.0' });
    const result = stream.push({ component: 'ki-card' });
    expect(result.ok).toBe(false);
    expect(result.diagnostics[0]?.rule).toBe('unsupported-version');
    expect(surface.querySelector('ki-card')).toBeNull();
  });

  it('rejects pushes after the stream is closed', () => {
    const stream = createStreamingRenderer({ surface });
    expect(stream.push({ component: 'ki-card' }).ok).toBe(true);
    stream.close();
    const after = stream.push({ component: 'ki-badge' });
    expect(after.ok).toBe(false);
    expect(surface.querySelector('ki-badge')).toBeNull();
    expect(surface.querySelectorAll('ki-card')).toHaveLength(1);
  });

  it('S4 S11 reports each streamed node at its own path, not a shared "root"', () => {
    // Regression: every pushed chunk was built at path "root", so a host could
    // not tell which streamed node dispatched an action. Each chunk now sits
    // at "stream[<n>]" (its attach order) and descendants keep the
    // renderUiSpec path grammar below it.
    const onAction = vi.fn<(event: ActionEvent) => void>();
    const stream = createStreamingRenderer({ surface, onAction, actions: ['pick'] });
    expect(stream.push({ component: 'ki-button', action: 'pick', slots: { '': ['one'] } }).ok).toBe(
      true,
    );
    expect(
      stream.push({
        component: 'ki-card',
        slots: {
          '': ['text', { component: 'ki-button', action: 'pick', slots: { '': ['two'] } }],
          footer: [{ component: 'ki-button', action: 'pick', slots: { '': ['three'] } }],
        },
      }).ok,
    ).toBe(true);
    const pathOf = (label: string): string | undefined => {
      onAction.mockClear();
      [...surface.querySelectorAll('ki-button')]
        .find((button) => button.textContent === label)
        ?.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
      expect(onAction).toHaveBeenCalledTimes(1);
      return onAction.mock.calls[0]?.[0]?.path;
    };
    expect(pathOf('one')).toBe('stream[0]');
    expect(pathOf('two')).toBe('stream[1].slots.[1]');
    expect(pathOf('three')).toBe('stream[1].slots.footer[0]');
  });

  it('S15 halts fail-closed when the accumulated stream trips the payload budget', () => {
    const chunk = streamChunk;
    const bytes = new TextEncoder().encode(JSON.stringify(chunk)).length;
    const stream = createStreamingRenderer({ surface, budgets: { maxBytes: bytes + 5 } });
    expect(stream.push(chunk).ok).toBe(true);
    const halted = stream.push(chunk);
    expect(halted.ok).toBe(false);
    expect(halted.diagnostics[0]?.rule).toBe('size-budget');
    // Once halted, further pushes stay rejected even without close().
    expect(stream.push({ component: 'ki-badge' }).ok).toBe(false);
    expect(surface.querySelectorAll('ki-card')).toHaveLength(1);
  });
});

describe('render defaults', () => {
  it('exposes safe default budgets a host may tighten', () => {
    expect(DEFAULT_RENDER_BUDGETS.maxDepth).toBeGreaterThan(0);
    expect(DEFAULT_RENDER_BUDGETS.maxNodes).toBeGreaterThan(0);
    expect(DEFAULT_RENDER_BUDGETS.maxBytes).toBeGreaterThan(0);
  });
});

describe('renderUiSpec — declared prop constraints bound every render', () => {
  it('S21 never renders a spec missing a required prop, naming the component and the prop', () => {
    const result = renderUiSpec(
      {
        version: 1,
        root: { component: 'ki-card', slots: { '': [{ component: 'ki-textarea' }] } },
      },
      { surface },
    );
    expect(result.ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
    const diagnostic = result.diagnostics[0];
    expect(diagnostic?.rule).toBe('missing-required-prop');
    expect(diagnostic?.path).toBe('root.slots.[0].props.label');
    expect(diagnostic?.message).toContain('ki-textarea');
    expect(diagnostic?.message).toContain('"label"');
  });

  it('S21 halts a stream on a chunk missing a required prop and attaches nothing of it', () => {
    const stream = createStreamingRenderer({ surface });
    const result = stream.push({ component: 'ki-textarea', props: { rows: 3 } });
    expect(result.ok).toBe(false);
    expect(result.diagnostics[0]?.rule).toBe('missing-required-prop');
    expect(surface.childNodes).toHaveLength(0);
  });

  it('S22 never renders a number beyond its declared bounds, naming the prop and the maximum', () => {
    const result = renderUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-indicator',
          props: { count: 1_000_000, label: 'Slide position' },
        },
      },
      { surface },
    );
    expect(result.ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
    const diagnostic = result.diagnostics[0];
    expect(diagnostic?.rule).toBe('prop-out-of-range');
    expect(diagnostic?.path).toBe('root.props.count');
    expect(diagnostic?.message).toContain('ki-indicator');
    expect(diagnostic?.message).toContain('"count"');
    expect(diagnostic?.message).toContain('20');
  });

  it('S22 rejects a live update that would take a number beyond its bounds and keeps the content', () => {
    const live = createLiveSurface({ surface });
    const inserted = live.apply({
      ops: [
        {
          node: {
            component: 'ki-indicator',
            id: 'dots',
            props: { count: 5, current: 2, label: 'Slide position' },
          },
          op: 'insert',
        },
      ],
    });
    expect(inserted.ok).toBe(true);
    const rejected = live.apply({ ops: [{ id: 'dots', op: 'set', props: { count: 1_000_000 } }] });
    expect(rejected.ok).toBe(false);
    expect(rejected.diagnostics[0]?.rule).toBe('prop-out-of-range');
    expect(surface.querySelector('ki-indicator')?.getAttribute('count')).toBe('5');
  });
});

describe('renderUiSpec — the host may restrict URL props to declared origins', () => {
  it.each(['https://tracker.example.net/p.gif', '/avatars/ana.png', '//tracker.example.net/p.gif'])(
    'S23 never renders the URL %j outside the allowed origins',
    (src) => {
      const result = renderUiSpec(
        { version: 1, root: avatar(src) },
        { allowedUrlOrigins, surface },
      );
      expect(result.ok).toBe(false);
      expect(surface.childNodes).toHaveLength(0);
      const diagnostic = result.diagnostics[0];
      expect(diagnostic?.rule).toBe('url-origin');
      expect(diagnostic?.path).toBe('root.props.src');
      expect(diagnostic?.message).toContain('"src"');

      const stream = createStreamingRenderer({ allowedUrlOrigins, surface });
      expect(stream.push(avatar(src)).diagnostics[0]?.rule).toBe('url-origin');
      expect(surface.childNodes).toHaveLength(0);
    },
  );

  it('S23 renders a URL of an allowed origin, complete and streamed', () => {
    const src = 'https://cdn.example.com/ana.png';
    expect(renderUiSpec({ version: 1, root: avatar(src) }, { allowedUrlOrigins, surface }).ok).toBe(
      true,
    );
    expect(surface.querySelector('ki-avatar')?.getAttribute('src')).toBe(src);
    expect(createStreamingRenderer({ allowedUrlOrigins, surface }).push(avatar(src)).ok).toBe(true);
  });

  it.each(internationalAvatarUrls)('S23 compares %s with the ASCII origin', (src, ok) => {
    const options = { allowedUrlOrigins: [internationalOrigin], surface };
    const result = renderUiSpec({ version: 1, root: avatar(src) }, options);
    expect(result.ok).toBe(ok);
    expect(surface.querySelector('ki-avatar')?.getAttribute('src')).toBe(ok ? src : undefined);
    const push = createStreamingRenderer(options).push(avatar(src));
    expect(push.ok).toBe(ok);
    if (!ok) {
      expect(result.diagnostics[0]?.rule).toBe('url-origin');
      expect(push.diagnostics[0]?.rule).toBe('url-origin');
    }
  });

  it('S23 holds every live batch to the allowed origins, inserts and updates alike', () => {
    const live = createLiveSurface({ allowedUrlOrigins, surface });
    const foreign = 'https://tracker.example.net/p.gif';
    const rejectedInsert = live.apply({ ops: [{ node: avatar(foreign), op: 'insert' }] });
    expect(rejectedInsert.diagnostics[0]?.rule).toBe('url-origin');
    expect(surface.childNodes).toHaveLength(0);

    const node = { ...avatar('https://cdn.example.com/ana.png'), id: 'ana' };
    expect(live.apply({ ops: [{ node, op: 'insert' }] }).ok).toBe(true);
    const rejectedSet = live.apply({ ops: [{ id: 'ana', op: 'set', props: { src: foreign } }] });
    expect(rejectedSet.ok).toBe(false);
    expect(rejectedSet.diagnostics[0]?.rule).toBe('url-origin');
    expect(surface.querySelector('ki-avatar')?.getAttribute('src')).toBe(
      'https://cdn.example.com/ana.png',
    );
  });
});

describe('renderUiSpec — clickable ki-card', () => {
  const title = { component: 'h3', slots: { '': ['Search index rebuild'] } };

  it('renders the card variant and accepts a safe relative href', () => {
    const result = renderUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-card',
          props: { variant: 'outlined', href: '/incidents/42' },
          slots: { header: [title] },
        },
      },
      { surface },
    );
    expect(result.ok).toBe(true);
    expect(surface.querySelector('ki-card')?.getAttribute('href')).toBe('/incidents/42');
    expect(surface.querySelector('ki-card')?.getAttribute('variant')).toBe('outlined');
    expect(surface.querySelector('h3')?.getAttribute('slot')).toBe('header');
  });

  it('applies the existing URL policy to card destinations', () => {
    const result = renderUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-card',
          props: { href: 'data:text/plain,invalid' },
          slots: { header: [title] },
        },
      },
      { surface },
    );
    expect(result.ok).toBe(false);
    expect(result.diagnostics[0]?.rule).toBe('url-scheme');
    expect(surface.childNodes).toHaveLength(0);
  });

  it('dispatches the card action only when declared', () => {
    const onAction = vi.fn<(event: ActionEvent) => void>();
    const root = {
      component: 'ki-card',
      props: { interactive: true },
      slots: { header: [title] },
      action: 'rebuild',
    };
    expect(renderUiSpec({ version: 1, root }, { surface, onAction }).ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
    expect(renderUiSpec({ version: 1, root, actions: ['rebuild'] }, { surface, onAction }).ok).toBe(
      true,
    );
    const card = surface.querySelector('ki-card');
    if (!card) throw new Error('Card fixture did not render');
    expect(card.hasAttribute('interactive')).toBe(true);
    card.dispatchEvent(new CustomEvent('ki-activate', { bubbles: true }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
  it('lets a card destination take precedence over a declared action', () => {
    const onAction = vi.fn<(event: ActionEvent) => void>();
    const result = renderUiSpec(
      {
        version: 1,
        actions: ['rebuild'],
        root: {
          component: 'ki-card',
          action: 'rebuild',
          props: { href: '/incidents/42', interactive: true },
          slots: { header: [title] },
        },
      },
      { surface, onAction },
    );
    expect(result.ok).toBe(true);
    const card = surface.querySelector('ki-card');
    if (!card) throw new Error('Card fixture did not render');
    expect(card.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))).toBe(
      true,
    );
    card.dispatchEvent(new CustomEvent('ki-activate', { bubbles: true }));
    expect(onAction).not.toHaveBeenCalled();
  });
});
