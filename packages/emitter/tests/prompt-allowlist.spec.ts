// @spec:301-catalog-host-options
import { catalogData, createCatalog } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { catalogPrompt as rootPrompt } from '../src/index.js';
import { catalogPrompt, restrictCatalog } from '../src/prop-aware-prompt.js';

it('S1 suppresses unreviewed consumer prose once a prop is removed', () => {
  const prop = { type: 'string', description: '' } as const;
  const tag = 'demo-prose';
  const registration = createCatalog({
    components: {
      [tag]: {
        tag,
        description:
          'Supply the web address where activation should go. Choose the dimensions that fit the page.',
        whenToUse: 'Keep the summary short. Introduce the workflow.',
        whenNotToUse: 'Use a different component for long workflows.',
        props: { href: { ...prop }, size: { ...prop } },
        slots: {},
        events: {},
        propGuidance: [
          { field: 'whenToUse', text: 'Keep the summary short.', props: [] },
          { field: 'whenToUse', text: 'Introduce the workflow.', props: ['href'] },
        ],
      },
    },
  });
  if (!registration.ok) throw new Error(JSON.stringify(registration.issues));
  const { catalog } = registration;
  const host = restrictCatalog(catalog, { [tag]: { ...catalog.components[tag], props: {} } });
  for (const verbosity of [undefined, 'compact'] as const) {
    const prompt = catalogPrompt(host, { verbosity, guidance: 'available-props' });
    expect(prompt.ok && prompt.artifact).not.toMatch(
      /web address|dimensions|Introduce the workflow/u,
    );
    expect(prompt.ok && prompt.artifact).toContain('Keep the summary short.');
    const root = rootPrompt(host, { verbosity });
    expect(root).toMatchObject({ ok: false, issues: [{ code: 'restricted-catalog' }] });
  }
});

it('S9 closed consumer prose needs an affirmative review in either verbosity', () => {
  const tag = 'demo-compose';
  const entry = {
    tag,
    description:
      'Use img-based logos when composing branding. Use strong-wrapped copy for emphasis. Put each item in a paragraph.',
    whenToUse: 'Put plain text in the default slot. Display a compact summary.',
    whenNotToUse: '',
    props: {},
    slots: { '': '' },
    events: {},
    propGuidance: [
      {
        field: 'whenToUse',
        text: 'Put plain text in the default slot.',
        props: [],
        closedSafe: true,
      },
      { field: 'whenToUse', text: 'Display a compact summary.', props: [] },
    ],
  };
  const host = {
    catalogSchemaVersion: catalogData.catalogSchemaVersion,
    components: { [tag]: entry },
  };
  for (const verbosity of [undefined, 'compact'] as const) {
    const prompt = catalogPrompt(host, { closedTree: true, verbosity });
    expect(prompt.ok && prompt.artifact).not.toMatch(
      /img-based|strong-wrapped|paragraph|compact summary/u,
    );
    expect(prompt.ok && prompt.artifact).toContain('Put plain text in the default slot.');
  }
});

it('S2 inherited property names are neither bindings nor catalog props', () => {
  const prop = { type: 'string', description: '' } as const;
  const tag = 'demo-own-keys';
  const entry = {
    tag,
    description: 'Use a reviewed display mode. Unreviewed mode.',
    whenToUse: '',
    whenNotToUse: '',
    props: { 'constructor-mode': prop, constructor: prop, toString: prop, ['__proto__']: prop },
    slots: {},
    events: {},
    propGuidance: [
      {
        field: 'description',
        text: 'Use a reviewed display mode.',
        props: ['constructor', 'toString', '__proto__'],
      },
    ],
    guidanceProps: ['constructor-mode', 'constructor', 'toString', '__proto__'],
  };
  const prompt = (props: typeof entry.props | Partial<typeof entry.props>) =>
    catalogPrompt(
      {
        catalogSchemaVersion: catalogData.catalogSchemaVersion,
        components: { [tag]: { ...entry, props } },
      },
      { guidance: 'available-props' },
    );
  const surviving: Partial<typeof entry.props> = { ...entry.props };
  delete surviving['constructor-mode'];
  const kept = prompt(surviving);
  expect(kept.ok && kept.artifact).toContain('Use a reviewed display mode.');
  expect(kept.ok && kept.artifact).not.toContain('Unreviewed mode.');
  const removed = prompt({});
  expect(removed.ok && removed.artifact).not.toContain('Use a reviewed display mode.');
});
