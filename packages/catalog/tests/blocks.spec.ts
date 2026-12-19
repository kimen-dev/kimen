// @spec:256-catalog-blocks
// @spec:257-states-and-settings-blocks
// @spec:258-pricing-block
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type ActionEvent,
  createLiveSurface,
  getBlock,
  listBlocks,
  prepareUiSpec,
  renderUiSpec,
  type UiSpecNode,
  validateUiSpec,
} from '../src/index.js';

function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Missing fixture value');
  return value;
}

function* descendants(node: UiSpecNode): Generator<UiSpecNode> {
  yield node;
  for (const slot of Object.values(node.slots ?? {})) {
    for (const child of slot) {
      if (typeof child !== 'string') yield* descendants(child);
    }
  }
}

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

  it('S1 uses a generic no-results heading when the query is omitted', () => {
    const example = required(getBlock('states')).example;
    const root = { ...example.root };
    delete root['query'];
    const result = prepareUiSpec({ ...example, root });
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const state = [...descendants(result.spec.root)].find(
      ({ component }) => component === 'ki-empty-state',
    );
    expect(state?.props).toMatchObject({ heading: 'No results', announce: true });
  });

  it('S2 refuses unknown blocks, keys and sources and oversized arrays', () => {
    const pricing = getBlock('pricing')?.example;
    const plans = pricing?.root['plans'] as unknown[];
    const compare = pricing?.root['compare'] as Record<string, unknown>;
    expect(validateUiSpec(pricing).ok).toBe(true);
    const wrongSource = validateUiSpec({
      ...pricing,
      root: { ...pricing?.root, compare: { ...compare, source: 'remote' } },
    });
    expect(wrongSource.issues).toEqual([expect.objectContaining({ path: 'root.compare.source' })]);
    const invalid = [
      { block: 'missing' },
      { ...pricing?.root, actions: pricing?.actions, extra: true },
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

  it('S1 expands each state with its own heading, description and next action', () => {
    const example = required(getBlock('states')).example;
    for (const [kind, icon, heading, description, label, action, variant, fields] of [
      [
        'first-use',
        'layout-dashboard',
        'No projects yet',
        'Create one to start.',
        'Create project',
        'create',
        'primary',
        { template: { action: 'template', label: 'Use template' } },
      ],
      [
        'no-results',
        'search',
        'No results for {query}',
        'Check your spelling.',
        'Clear filters',
        'clear-filters',
        'secondary',
        { query: 'webhok' },
      ],
      [
        'no-access',
        'lock',
        'Members only',
        'Ask your administrator.',
        'Request access',
        'request',
        'secondary',
        {},
      ],
      [
        'error',
        'triangle-alert',
        'Could not load',
        'Your work is safe.',
        'Try again',
        'retry',
        'primary',
        { errorId: 'req_8f3a21', errorIdLabel: 'Error ID', copyLabel: 'Copy error ID' },
      ],
    ] as const) {
      const surface = document.createElement('div');
      const onAction = vi.fn<(event: ActionEvent) => void>();
      const result = renderUiSpec(
        {
          ...example,
          actions: [action, ...(kind === 'first-use' ? ['template'] : [])],
          root: {
            block: 'states',
            pageTitle: 'Projects',
            kind,
            heading,
            description,
            action,
            actionLabel: label,
            ...fields,
          },
        },
        { onAction, surface },
      );
      expect(result.ok, JSON.stringify(result)).toBe(true);
      const state = required(surface.querySelector('ki-empty-state'));
      expect(state.getAttribute('heading')).toBe(heading.replace('{query}', 'webhok'));
      expect(state.getAttribute('icon-name')).toBe(icon);
      expect(state.textContent).toContain(description);
      const buttons = [...state.querySelectorAll<HTMLElement>('ki-button')];
      expect(buttons.map((button) => [button.textContent, button.getAttribute('variant')])).toEqual(
        [[label, variant], ...(kind === 'first-use' ? [['Use template', 'secondary']] : [])],
      );
      for (const button of buttons) button.click();
      expect(onAction.mock.calls.map(([event]) => event.action)).toEqual([
        action,
        ...(kind === 'first-use' ? ['template'] : []),
      ]);
      const copy = surface.querySelector('ki-copy-button');
      if (kind === 'error') {
        expect(copy?.getAttribute('value')).toBe('req_8f3a21');
        expect(copy?.getAttribute('label')).toBe('Copy error ID');
      } else {
        expect(copy).toBeNull();
      }
    }
  });

  it.each([{ indices: [1] }, { indices: [0, 1] }, { indices: [0, 1, 2] }])(
    'S7 accepts plan indices $indices with matching rows',
    ({ indices }) => {
      const example = required(getBlock('pricing')).example;
      const plans = example.root['plans'] as object[];
      const compare = example.root['compare'] as { rows: { values: unknown[] }[] };
      const rows = compare.rows.map((row) => ({
        ...row,
        values: indices.map((index) => row.values[index]),
      }));
      const root = {
        ...example.root,
        plans: indices.map((index) => plans[index]),
        compare: { ...compare, rows },
      };
      const result = prepareUiSpec({ ...example, root });
      if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
      const nodes = [...descendants(result.spec.root)];
      expect(
        nodes.filter(({ component, props }) => component === 'th' && props?.['scope'] === 'col'),
      ).toHaveLength(indices.length + 1);
      expect(
        validateUiSpec({
          ...example,
          root: {
            ...root,
            compare: {
              ...compare,
              rows: rows.map((row) => ({ ...row, values: [...row.values, false] })),
            },
          },
        }).ok,
      ).toBe(false);
    },
  );

  it('S7 passes bounded host errors to the Settings input', () => {
    const example = required(getBlock('settings')).example;
    const cards = structuredClone(example.root['cards']) as { fields: Record<string, unknown>[] }[];
    const field = required(required(cards[0]).fields[0]);
    field['custom-error'] = 'Name is already in use';
    const result = prepareUiSpec({ ...example, root: { ...example.root, cards } });
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    expect(
      [...descendants(result.spec.root)].find(({ component }) => component === 'ki-input')?.props?.[
        'custom-error'
      ],
    ).toBe('Name is already in use');
    field['custom-error'] = 42;
    expect(validateUiSpec({ ...example, root: { ...example.root, cards } }).ok).toBe(false);
  });

  it('S8 accepts an embedded heading level and rejects levels outside 2 through 6', () => {
    const example = required(getBlock('states')).example;
    for (const headingLevel of [1, 2, 3, 6, 7, 3.5]) {
      const spec = {
        ...example,
        root: { component: 'section', slots: { '': [{ ...example.root, headingLevel }] } },
      };
      expect(validateUiSpec(spec).ok).toBe([2, 3, 6].includes(headingLevel));
    }
  });

  it('S1 expands the Pricing recommendation and comparison instead of authoring HTML', () => {
    const result = prepareUiSpec(getBlock('pricing')?.example);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const grids = [...descendants(result.spec.root)].filter(
      ({ props }) => props?.['data-ki-block-layout'] === 'plan-grid',
    );
    expect(grids).toHaveLength(2);
    for (const grid of grids) {
      expect(
        [...descendants(grid)].filter(
          ({ component, props }) => component === 'ki-button' && props?.['variant'] === 'primary',
        ),
      ).toHaveLength(1);
    }
    const output = JSON.stringify(result);
    expect(output).toContain('"name":"check"');
    expect(output).toContain('"component":"ki-table"');
  });

  it('S2 keeps each save linked only to the fields of its card', () => {
    const result = prepareUiSpec(getBlock('settings')?.example);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const nodes = [...descendants(result.spec.root)];
    const byName = (name: string) => nodes.find((node) => node.props?.['name'] === name)?.id;
    const collects = nodes.flatMap(({ collect }) => (collect === undefined ? [] : [collect]));
    expect(collects).toEqual([
      {
        language: byName('language'),
        summary: byName('summary'),
        'workspace-name': byName('workspace-name'),
      },
      { notify: byName('notify') },
    ]);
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

  it.each([
    'workspace.keep',
    'settings.group',
    'settings.back',
    'workspace.save',
    'notifications.save',
  ])('S3 rejects Settings when approval reuses %s', (action) => {
    const example = required(getBlock('settings')).example;
    const root = { ...example.root, danger: { ...(example.root['danger'] as object), action } };
    expect(validateUiSpec({ ...example, root }).issues).toContainEqual(
      expect.objectContaining({
        message: 'The destructive action belongs only to confirmation approval',
      }),
    );
  });

  it('keeps every discovery example valid', () => {
    expect(listBlocks().map(({ id }) => id)).toEqual([
      'agent-workspace',
      'chat-welcome',
      'create-record',
      'dashboard',
      'list-detail',
      'onboarding',
      'pricing',
      'report',
      'settings',
      'states',
    ]);
    for (const { id } of listBlocks()) expect(validateUiSpec(getBlock(id)?.example).ok).toBe(true);
  });
});

it('S8 inserts two Settings instances, replaces the selected root, then removes only that root', () => {
  const example = required(getBlock('settings')).example;
  vi.stubGlobal(
    Symbol.for('kimen.icon-registry.v1'),
    new Map(
      listBlocks().flatMap((block) => block.icons.map((icon) => [icon, '<path />'] as const)),
    ),
  );
  try {
    const surface = document.createElement('div');
    const live = createLiveSurface({ actions: example.actions, surface });
    const root = { ...example.root };
    delete root['id'];
    const one = { ...root, id: 'one', title: 'First settings' };
    const two = { ...root, id: 'two', title: 'Second settings' };
    for (const node of [one, two]) {
      const result = live.apply({ ops: [{ op: 'insert', node }] });
      expect(result.ok, JSON.stringify(result.diagnostics)).toBe(true);
    }
    expect(live.apply({ ops: [{ op: 'insert', node: root }] }).diagnostics[0]?.path).toContain(
      '.id',
    );
    const before = [...descendants(required(live.snapshot().nodes[1]))];
    const cards = structuredClone(root['cards']) as { fields: unknown[] }[];
    for (const card of cards) card.fields.reverse();
    const replaced = live.apply({
      ops: [
        {
          op: 'replace',
          id: 'two',
          node: { ...two, cards: cards.reverse(), title: 'Updated settings' },
        },
      ],
    });
    const after = [...descendants(required(live.snapshot().nodes[1]))];
    const identities = (nodes: readonly UiSpecNode[]) =>
      Object.fromEntries(
        nodes.flatMap(({ id, props, component }) => {
          if (id === undefined) return [];
          const key = props?.['name'] ?? props?.['aria-label'] ?? props?.['value'];
          return key === undefined ? [] : [[`${component}:${String(key)}`, id]];
        }),
      );
    const beforeChildren = identities(before.slice(1));
    const afterChildren = identities(after.slice(1));
    expect(afterChildren).toEqual(beforeChildren);
    expect(afterChildren['ki-input:workspace-name']).toEqual(expect.any(String));
    expect(replaced.ok, JSON.stringify(replaced.diagnostics)).toBe(true);
    expect(surface.textContent).toContain('Updated settings');
    expect(live.apply({ ops: [{ op: 'remove', id: 'two' }] }).ok).toBe(true);
    expect(surface.querySelectorAll('section[aria-label$="settings"]')).toHaveLength(1);
    expect(surface.textContent).toContain('First settings');
  } finally {
    vi.unstubAllGlobals();
  }
});

it('S1 S6 uses authored plan order for wide cards, headers and comparison cells', () => {
  vi.stubGlobal(
    Symbol.for('kimen.icon-registry.v1'),
    new Map([
      ['star', '<path />'],
      ['check', '<path />'],
    ]),
  );
  try {
    const surface = document.createElement('div');
    expect(renderUiSpec(getBlock('pricing')?.example, { surface }).ok).toBe(true);
    const plans = [
      ...surface.querySelectorAll(
        '[data-ki-block-layout="body"] > [data-ki-block-layout="plan-grid"] > section',
      ),
    ];
    expect(
      plans.map((plan) => [
        plan.getAttribute('aria-label'),
        plan.querySelector('ki-button')?.getAttribute('variant'),
      ]),
    ).toEqual([
      ['Free', 'secondary'],
      ['Pro', 'primary'],
      ['Enterprise', 'secondary'],
    ]);
    expect(
      [...surface.querySelectorAll('thead th')].map((cell) => [
        cell.textContent,
        cell.getAttribute('scope'),
      ]),
    ).toEqual([
      ['Feature', 'col'],
      ['Free', 'col'],
      ['Pro', 'col'],
      ['Enterprise', 'col'],
    ]);
    const featureRow = required(surface.querySelectorAll('tbody tr')[1]);
    expect(
      [...featureRow.querySelectorAll('td')].map(
        (cell) => cell.querySelector('ki-icon')?.getAttribute('label') ?? cell.textContent,
      ),
    ).toEqual(['—Not included', 'Included', 'Included']);
  } finally {
    vi.unstubAllGlobals();
  }
});
