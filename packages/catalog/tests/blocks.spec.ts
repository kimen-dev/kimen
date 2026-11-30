// @spec:256-catalog-blocks
// @spec:257-states-and-settings-blocks
// @spec:258-pricing-block
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getBlock, listBlocks, prepareUiSpec, renderUiSpec, validateUiSpec } from '../src/index.js';

describe('page patterns', () => {
  beforeEach(() => {
    const icons = listBlocks().flatMap((block) => block.icons);
    vi.stubGlobal(
      Symbol.for('kimen.icon-registry.v1'),
      new Map(icons.map((icon) => [icon, '<path />'])),
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  it('S1 expands at the root and inside a card and validates the ordinary output', () => {
    const example = getBlock('states')?.example;
    expect(example).toBeDefined();
    const page = prepareUiSpec(example);
    if (!page.ok) throw new Error(JSON.stringify(page.diagnostics));
    expect(page.spec.root.component).toBe('main');
    expect(validateUiSpec(page.spec).ok).toBe(true);
    expect(prepareUiSpec(example)).toEqual(page);
    const nested = prepareUiSpec({
      actions: example?.actions,
      root: { component: 'ki-card', slots: { '': [example?.root] } },
      version: 1,
    });
    expect(nested.ok && nested.spec.root.slots?.['']?.[0]).toMatchObject({
      component: 'section',
    });
    expect(JSON.stringify(nested)).not.toContain('"h1"');
  });

  it('S2 refuses unknown blocks, keys and sources and oversized arrays', () => {
    const pricing = getBlock('pricing')?.example;
    const plans = pricing?.root['plans'] as unknown[];
    const invalid = [
      { block: 'missing' },
      { ...pricing?.root, actions: pricing?.actions, extra: true },

      { ...pricing?.root, actions: pricing?.actions, compare: { source: 'remote', rows: [] } },
    ];
    for (const spec of invalid) expect(validateUiSpec(spec).ok).toBe(false);
    const tooManyPlans = validateUiSpec({
      ...pricing?.root,
      actions: pricing?.actions,
      plans: [...plans, { ...(structuredClone(plans[0]) as object), name: 'Team' }],
    });
    expect(tooManyPlans.issues[0]?.path).toBe('spec.plans');
    expect(validateUiSpec(getBlock('states')?.example.root).ok).toBe(false);
  });

  it('S1 gives each state its own icon and exposes the error id to the clipboard control', () => {
    const example = getBlock('states')?.example;
    for (const [kind, icon] of [
      ['first-use', 'layout-dashboard'],
      ['no-results', 'search'],
      ['no-access', 'lock'],
      ['error', 'triangle-alert'],
    ] as const) {
      const base = { ...example?.root };
      delete base['query'];
      const root = {
        ...base,
        kind,
        ...(kind === 'error'
          ? { errorId: 'req_8f3a21', errorIdLabel: 'Error ID', copyLabel: 'Copy error ID' }
          : {}),
      };
      const result = prepareUiSpec({ ...example, root });
      expect(result.ok, JSON.stringify(result)).toBe(true);
      expect(JSON.stringify(result)).toContain(`"icon-name":"${icon}"`);
      if (kind === 'error') {
        expect(JSON.stringify(result)).toContain('"value":"req_8f3a21"');
      }
    }
  });

  it('S1 expands the Pricing recommendation and comparison instead of authoring HTML', () => {
    const result = prepareUiSpec(getBlock('pricing')?.example);
    expect(result.ok, JSON.stringify(result)).toBe(true);
    const output = JSON.stringify(result);
    expect(output.match(/"variant":"primary"/gu)).toHaveLength(1);
    expect(output).toContain('"name":"check"');
    expect(output).toContain('"component":"ki-table"');
  });

  it('S2 builds one save that collects only the ids belonging to its Settings card', () => {
    const result = prepareUiSpec(getBlock('settings')?.example);
    expect(result.ok, JSON.stringify(result)).toBe(true);
    const output = JSON.stringify(result);
    expect(output.match(/"collect":/gu)).toHaveLength(2);
    expect(output).toContain('"workspace-name":"b1-f1"');
    expect(output).toContain('"summary":"b1-f3"');
    expect(output).toContain('"notify":"b1-f4"');
  });

  it('S3 keeps hostile copy inert and rejects the same data in an action or an unknown slot', () => {
    const example = getBlock('states')?.example;
    const markup = '<img src=x onerror=alert(1)>';
    const spec = { ...example, root: { ...example?.root, description: markup } };
    const surface = document.createElement('div');
    expect(renderUiSpec(spec, { surface }).ok).toBe(true);
    expect(surface.textContent).toContain(markup);
    expect(surface.querySelector('img')).toBeNull();
    expect(validateUiSpec({ ...spec, root: { ...spec.root, action: markup } }).ok).toBe(false);
    expect(validateUiSpec({ ...spec, root: { ...spec.root, html: markup } }).ok).toBe(false);
  });

  it('charges the expanded tree against the usual byte and node caps', () => {
    const example = getBlock('pricing')?.example;
    const bytes = new TextEncoder().encode(JSON.stringify(example)).length;
    expect(prepareUiSpec(example, { budgets: { maxBytes: bytes } }).diagnostics[0]?.rule).toBe(
      'size-budget',
    );
    expect(prepareUiSpec(example, { budgets: { maxNodes: 10 } }).diagnostics[0]?.rule).toBe(
      'node-count-budget',
    );
  });

  it('S3 reserves Settings destructive intent for the approval button', () => {
    const example = getBlock('settings')?.example;
    const danger = example?.root['danger'] as Record<string, unknown> | undefined;
    const root = { ...example?.root, danger: { ...danger, denyAction: danger?.['action'] } };
    expect(validateUiSpec({ ...example, root }).ok).toBe(false);
  });

  it('keeps every discovery example valid', () => {
    expect(listBlocks().map(({ id }) => id)).toEqual(['pricing', 'settings', 'states']);
    for (const { id } of listBlocks()) expect(validateUiSpec(getBlock(id)?.example).ok).toBe(true);
  });
});
