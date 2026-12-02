// @spec:301-catalog-host-options
import { catalogData, createCatalog } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { catalogPrompt as rootPrompt } from '../src/index.js';
import { catalogPrompt } from '../src/prop-aware-prompt.js';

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
  const host = { ...catalog, components: { [tag]: { ...catalog.components[tag], props: {} } } };
  for (const verbosity of [undefined, 'compact'] as const) {
    const prompt = catalogPrompt(host, { verbosity, guidance: 'available-props' });
    expect(prompt.ok && prompt.artifact).not.toMatch(
      /web address|dimensions|Introduce the workflow/u,
    );
    expect(prompt.ok && prompt.artifact).toContain('Keep the summary short.');
    const root = rootPrompt(host, { verbosity });
    expect(root.ok && root.artifact).not.toMatch(/web address|dimensions|Introduce the workflow/u);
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
