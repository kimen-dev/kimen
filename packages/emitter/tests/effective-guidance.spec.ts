// @spec:301-catalog-host-options
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import {
  catalogData,
  createCatalog,
  renderUiSpec,
  type Catalog,
  type CatalogEntry,
} from '@kimen/catalog';
import { expect, it } from 'vitest';
import { catalogPrompt as rootPrompt } from '../src/index.js';
import { catalogPrompt, restrictCatalog } from '../src/prop-aware-prompt.js';

function narrow(
  tag: keyof typeof catalogData.components,
  removed: readonly string[],
): CatalogEntry {
  const entry = catalogData.components[tag];
  return {
    ...entry,
    props: Object.fromEntries(
      Object.entries(entry.props).filter(([name]) => !removed.includes(name)),
    ),
  };
}

function offer(...entries: readonly CatalogEntry[]): Catalog {
  return {
    ...catalogData,
    restricted: true,
    components: Object.fromEntries(entries.map((entry) => [entry.tag, entry])),
  };
}

function promptText(result: ReturnType<typeof catalogPrompt>): string {
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.artifact;
}

it('S1 admits chart prose only for an eligible plot that accepts every bound field', () => {
  const base = catalogData.components['ki-chart'];
  const binding = (text: string, props: readonly string[], plots?: readonly string[]) => ({
    field: 'description',
    text,
    props,
    plots,
    closedSafe: true,
  });
  const approvals = [
    binding('Set a custom bucket count.', ['bins'], ['histogram']),
    binding('Show the two ends of each flow.', ['nodes', 'links'], ['sankey']),
    binding('Compare distributions over numeric data.', ['type', 'x', 'data'], ['histogram']),
    binding('This message did not declare a plot.', ['type']),
    binding('This flow uses buckets.', ['nodes', 'bins'], ['sankey', 'histogram']),
  ];
  const chart = (props: CatalogEntry['props']) =>
    offer({
      ...base,
      guidanceProps: Object.keys(base.props),
      description: approvals.map(({ text }) => text).join(' '),
      props,
      propGuidance: approvals,
    });
  const { props } = narrow('ki-chart', ['x']);
  for (const verbosity of [undefined, 'compact'] as const) {
    for (const closedTree of [false, true]) {
      const options = { verbosity, closedTree, guidance: 'available-props' } as const;
      const sankey = promptText(catalogPrompt(chart(props), options));
      expect(sankey).toContain(approvals[1]?.text);
      for (const i of [0, 2, 3, 4]) expect(sankey).not.toContain(approvals[i]?.text);
      const values = base.props.type.values.filter((type) => type !== 'histogram');
      const noHistogram = promptText(
        catalogPrompt(chart({ ...base.props, type: { ...base.props.type, values } }), options),
      );
      expect(noHistogram).toContain(approvals[1]?.text);
      for (const i of [0, 2, 3, 4]) expect(noHistogram).not.toContain(approvals[i]?.text);
      const histogram = promptText(
        catalogPrompt(
          chart({ ...base.props, type: { ...base.props.type, values: ['histogram'] } }),
          options,
        ),
      );
      expect(histogram).toContain(approvals[0]?.text);
      expect(histogram).toContain(approvals[2]?.text);
      for (const i of [1, 3, 4]) expect(histogram).not.toContain(approvals[i]?.text);
    }
  }
});

it('S2 preserves plot declarations from a registered chart and guards inherited prop names', () => {
  const sentence = 'Chart the distribution.';
  const entry = {
    ...catalogData.components['ki-chart'],
    description: sentence,
    propGuidance: [
      {
        field: 'description',
        text: sentence,
        props: ['x', 'data'],
        plots: ['histogram'],
        closedSafe: true,
      },
    ],
  };
  const registration = createCatalog({ components: { 'ki-chart': structuredClone(entry) } });
  if (!registration.ok) throw new Error(JSON.stringify(registration.issues));
  expect(registration.catalog.components['ki-chart']?.propGuidance).toEqual(entry.propGuidance);
  expect(promptText(catalogPrompt(registration.catalog, { closedTree: true }))).toContain(sentence);
  const invalid = createCatalog({
    components: {
      'ki-chart': structuredClone({
        ...entry,
        props: {
          ...entry.props,
          hasOwnProperty: { type: 'string', description: 'Inherited name' },
        },
      }),
    },
  });
  expect(invalid.ok).toBe(false);
  if (!invalid.ok)
    expect(invalid.issues).toContainEqual(
      expect.objectContaining({
        code: 'malformed-constraint',
        path: 'definition.components.ki-chart.props.hasOwnProperty',
      }),
    );
});

it('S1 recommends removable chips only when the chip or its group offers input', () => {
  const chip = catalogData.components['ki-chip'];
  const group = catalogData.components['ki-chip-group'];
  const noType = narrow('ki-chip', ['type']);
  const withoutInput = {
    ...chip,
    props: { ...chip.props, type: { ...chip.props.type, values: ['assist'] } },
  };
  const withoutGroupInput = {
    ...group,
    props: { ...group.props, type: { ...group.props.type, values: ['filter'] } },
  };
  const options = { verbosity: 'compact' } as const;
  const cases = [
    { entries: [noType], canRemove: false },
    { entries: [withoutInput, withoutGroupInput], canRemove: false },
    { entries: [chip], canRemove: true },
    { entries: [noType, group], canRemove: true },
    { entries: [withoutInput, group], canRemove: true },
    { entries: [narrow('ki-chip', ['removable']), group], canRemove: false },
  ];
  for (const guidance of [undefined, 'available-props'] as const) {
    for (const { entries, canRemove } of cases) {
      for (const closedTree of [false, true]) {
        const text = promptText(
          catalogPrompt(offer(...entries), { ...options, closedTree, guidance }),
        );
        const instructions = text
          .split('\n')
          .filter((line) => line.startsWith('- For bound actions, '));
        const events = text.split('\n').find((line) => line.startsWith('- Events ('));
        expect(
          instructions.some((line) => /set [`"]removable[`"] to true on input chips/u.test(line)),
        ).toBe(canRemove);
        expect(events?.includes('ki-remove for removable input')).toBe(canRemove);
      }
    }
  }
});

async function fixtureDocument() {
  const resolveCatalogDependency = createRequire(
    new URL('../../catalog/package.json', import.meta.url),
  );
  const { Window } = (await import(
    pathToFileURL(resolveCatalogDependency.resolve('happy-dom')).href
  )) as {
    Window: new () => { document: Document; happyDOM: { close: () => Promise<void> } };
  };
  return new Window();
}

it('S1 a restricted dialog accepts shorthand on ki-close and offers the event map', async () => {
  const catalog = offer(narrow('ki-dialog', ['confirm-label']));
  const realm = await fixtureDocument();
  try {
    const surface = realm.document.createElement('main');
    const actions: string[] = [];
    const result = renderUiSpec(
      {
        version: 1,
        actions: ['dismiss'],
        root: { component: 'ki-dialog', action: 'dismiss', props: { heading: 'Details' } },
      },
      { catalog, surface, closedTree: true, onAction: (action) => actions.push(action.action) },
    );
    expect(result.ok).toBe(true);
    const dialog = surface.querySelector('ki-dialog');
    const EventType = realm.document.defaultView?.Event;
    if (!dialog || !EventType) throw new Error('dialog event fixture did not mount');
    dialog.dispatchEvent(new EventType('ki-confirm', { bubbles: true }));
    expect(actions).toEqual([]);
    dialog.dispatchEvent(new EventType('ki-close', { bubbles: true }));
    expect(actions).toEqual(['dismiss']);
    for (const guidance of [undefined, 'available-props'] as const) {
      const text = promptText(
        catalogPrompt(catalog, { closedTree: true, verbosity: 'compact', guidance }),
      );
      expect(text).toContain('an action name fires on `ki-close`');
      expect(text).toContain('{"<event>": "<action>"}');
      expect(text).not.toContain('an action name alone is rejected');
    }
  } finally {
    await realm.happyDOM.close();
  }
});

it('S1 S9 restores reviewed dialog invokers, accessible names and source references', async () => {
  const cases = [
    ['ki-dialog', 'Visible dialog title and accessible-name source.', ['heading']],
    ['ki-drawer', 'Provide a heading whenever the drawer opens.', ['heading']],
    ['ki-switch', 'Visible label and accessible name.', []],
  ] as const;
  for (const [tag, sentence, dependencies] of cases) {
    for (const verbosity of [undefined, 'compact'] as const) {
      expect(
        promptText(catalogPrompt(offer(narrow(tag, [])), { closedTree: true, verbosity })),
      ).toContain(sentence);
      for (const name of dependencies) {
        expect(
          promptText(catalogPrompt(offer(narrow(tag, [name])), { closedTree: true, verbosity })),
        ).not.toContain(sentence);
      }
    }
  }
  const realm = await fixtureDocument();
  try {
    const surface = realm.document.createElement('main');
    const result = renderUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-card',
          slots: {
            '': [
              {
                component: 'ki-button',
                props: { command: 'show-modal', commandfor: 'details' },
                slots: { '': ['Open'] },
              },
              {
                component: 'ki-icon-button',
                props: { label: 'Open details', command: 'show-modal', commandfor: 'details' },
              },
              { component: 'ki-dialog', id: 'details', props: { heading: 'Details' } },
              { component: 'ki-drawer', props: { heading: 'Filters' } },
              { component: 'ki-switch', slots: { '': ['Show details'] } },
              { component: 'ki-citation', props: { ref: 'references' } },
              {
                component: 'ki-sources',
                slots: {
                  '': [
                    {
                      component: 'ki-source',
                      props: {
                        'source-id': 'references',
                        title: 'References',
                        snippet: 'Reference text',
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      },
      { surface, closedTree: true },
    );
    expect(result).toEqual({ ok: true, diagnostics: [] });
  } finally {
    await realm.happyDOM.close();
  }
});

it('S9 pairs the source-id on the offered source with ref on the citation', () => {
  const fixtures = [narrow('ki-citation', []), narrow('ki-sources', [])];
  const pairing =
    'Use the same value in `ki-source.props["source-id"]` and `ki-citation.props.ref`.';
  for (const verbosity of [undefined, 'compact'] as const) {
    const options = { closedTree: true, verbosity };
    const offered = offer(...fixtures, narrow('ki-source', []));
    const text = promptText(catalogPrompt(offered, options));
    const open = promptText(catalogPrompt(offered, { verbosity, guidance: 'available-props' }));
    expect(open).toContain(pairing);
    expect(open).not.toContain('ID or source-id');
    expect(open).not.toContain('on both the source and its citations');
    expect(text).toContain(pairing);
    expect(text).not.toContain('ID or source-id');
    expect(text).not.toContain('on both the source and its citations');
    for (const names of [['source-id'], ['title'], ['href', 'snippet']]) {
      const withheld = promptText(
        catalogPrompt(offer(...fixtures, narrow('ki-source', names)), options),
      );
      expect(withheld).not.toContain(pairing);
    }
  }
});

it('S9 recommends command and commandfor only for an offered dialog and names its node ID', async () => {
  const advice = 'Set `commandfor` to the `ki-dialog` node ID in the same spec.';
  const realm = await fixtureDocument();
  try {
    for (const tag of ['ki-button', 'ki-icon-button'] as const) {
      const dialog = narrow('ki-dialog', []);
      const card = narrow('ki-card', []);
      const invoker = narrow(tag, []);
      const surface = realm.document.createElement('main');
      const trigger = {
        component: tag,
        props: {
          command: 'show-modal',
          commandfor: 'details',
          ...(tag === 'ki-icon-button' ? { label: 'Open details' } : {}),
        },
        ...(tag === 'ki-button' ? { slots: { '': ['Open'] } } : {}),
      };
      const spec = {
        version: 1,
        root: {
          component: 'ki-card',
          slots: {
            '': [trigger, { component: 'ki-dialog', id: 'details', props: { heading: 'Details' } }],
          },
        },
      };
      expect(
        renderUiSpec(spec, { surface, closedTree: true, catalog: offer(invoker, card, dialog) }).ok,
      ).toBe(true);
      expect(surface.querySelector(tag)?.getAttribute('commandfor')).toBe(
        surface.querySelector('ki-dialog')?.id,
      );
      for (const verbosity of [undefined, 'compact'] as const) {
        const options = { closedTree: true, verbosity };
        for (const other of [offer(invoker, card), offer(invoker, card, dialog)]) {
          const omitted = promptText(
            catalogPrompt(other, { ...options, components: [tag, 'ki-card'] }),
          );
          expect(omitted).not.toContain('connect a dialog declaratively');
          expect(omitted).not.toContain(advice);
        }
        expect(promptText(catalogPrompt(offer(invoker, card, dialog), options))).toContain(advice);
        for (const name of ['command', 'commandfor']) {
          const missing = offer(narrow(tag, [name]), card, dialog);
          expect(promptText(catalogPrompt(missing, options))).not.toContain(advice);
        }
      }
    }
  } finally {
    await realm.happyDOM.close();
  }
});

it('S1 explains that only a non-blank confirm-label selects ki-confirm', async () => {
  const catalog = offer(narrow('ki-dialog', []));
  const realm = await fixtureDocument();
  try {
    for (const [label, expected] of [
      [undefined, 'ki-close'],
      ['', 'ki-close'],
      [' \t ', 'ki-close'],
      ['Confirm', 'ki-confirm'],
    ] as const) {
      const surface = realm.document.createElement('main');
      const fired: string[] = [];
      const props = {
        heading: 'Details',
        ...(label === undefined ? {} : { 'confirm-label': label }),
      };
      expect(
        renderUiSpec(
          {
            version: 1,
            actions: ['activate'],
            root: { component: 'ki-dialog', action: 'activate', props },
          },
          { catalog, surface, closedTree: true, onAction: (action) => fired.push(action.action) },
        ).ok,
      ).toBe(true);
      const dialog = surface.querySelector('ki-dialog');
      const EventType = realm.document.defaultView?.Event;
      if (!dialog || !EventType) throw new Error('dialog event fixture did not mount');
      for (const event of ['ki-close', 'ki-confirm']) {
        fired.length = 0;
        dialog.dispatchEvent(new EventType(event, { bubbles: true }));
        expect(fired).toEqual(event === expected ? ['activate'] : []);
      }
    }
    for (const guidance of [undefined, 'available-props'] as const) {
      for (const verbosity of [undefined, 'compact'] as const) {
        const text = promptText(catalogPrompt(catalog, { closedTree: true, verbosity, guidance }));
        expect(text).toContain('non-blank `confirm-label`');
      }
    }
  } finally {
    await realm.happyDOM.close();
  }
});

it('S1 uses a registered entry’s original vocabulary even when its tag matches a stock tag', () => {
  const title = 'Consumer card.';
  const registered = createCatalog({
    components: {
      'ki-card': {
        tag: 'ki-card',
        description: title,
        whenToUse: 'Show a brief note.',
        whenNotToUse: 'Skip it for headings.',
        props: { label: { type: 'string', description: 'Visible title.' } },
        slots: {},
        events: {},
      },
    },
  });
  if (!registered.ok) throw new Error(JSON.stringify(registered.issues));
  for (const prompt of [rootPrompt, catalogPrompt]) {
    expect(promptText(prompt(registered.catalog))).toContain(title);
  }
});

it.each([undefined, 'available-props'] as const)(
  'S1 filters a registered enum narrowed by the host with guidance %s',
  (guidance) => {
    const tag = 'host-status';
    const result = createCatalog({
      components: {
        [tag]: {
          tag,
          description: 'Shows the workflow status.',
          whenToUse: 'Set mode to legacy for older records.',
          whenNotToUse: 'Use a different component for metrics.',
          propGuidance: [
            { field: 'description', text: 'Shows the workflow status.', props: [] },
            { field: 'whenToUse', text: 'Set mode to legacy for older records.', props: ['mode'] },
          ],
          props: {
            mode: {
              type: 'enum',
              values: ['legacy', 'current'],
              default: 'legacy',
              description: 'Use legacy when showing an older record.',
            },
          },
          slots: {},
          events: {},
        },
      },
    });
    if (!result.ok) throw new Error(JSON.stringify(result.issues));
    expect(rootPrompt(result.catalog).ok).toBe(true);
    const entry = result.catalog.components[tag];
    const narrowed = restrictCatalog(result.catalog, {
      [tag]: {
        ...entry,
        props: { mode: { ...entry.props.mode, values: ['current'] } },
      },
    });
    for (const copy of [{ ...narrowed }, structuredClone(narrowed), narrowed]) {
      for (const verbosity of [undefined, 'compact'] as const) {
        const text = promptText(catalogPrompt(copy, { guidance, verbosity }));
        expect(text).toContain('`mode` (enum: "current")');
        expect(text).toContain('Shows the workflow status.');
        expect(text).not.toContain('legacy');
      }
    }
    expect(narrowed.components[tag]?.props.mode).not.toHaveProperty('default');
    expect(JSON.stringify(narrowed)).not.toContain('legacy');
    const extension = createCatalog(
      { components: { 'extra-status': { ...entry, tag: 'extra-status' } } },
      { extend: structuredClone(narrowed) },
    );
    expect(extension.ok).toBe(true);
    if (!extension.ok) throw new Error(JSON.stringify(extension.issues));
    expect(
      promptText(catalogPrompt(extension.catalog, { components: [tag], guidance })),
    ).not.toContain('legacy');
  },
);
