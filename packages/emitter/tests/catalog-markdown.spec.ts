// @spec:314-consumer-agent-discovery
import { createCatalog } from '@kimen/catalog';
import { expect, it } from 'vitest';

import { formatCatalogMarkdown } from '../src/index.js';

it('S5: formats a stable Markdown contract from the catalog metadata', () => {
  const entry = {
    description: 'Shows delivery status.',
    events: { 'example-confirm': 'Confirms delivery.' },
    props: { label: { description: 'Status label.', required: true, type: 'string' } },
    slots: { '': 'Additional status information.' },
    tag: 'example-status',
    whenNotToUse: 'Use plain text for static labels.',
    whenToUse: 'Show the status of one delivery.',
  } as const;
  const result = createCatalog({
    components: {
      'example-status': entry,
      'example-note': { ...structuredClone(entry), tag: 'example-note' },
    },
  });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  const { catalog } = result;
  const reordered = {
    ...catalog,
    components: Object.fromEntries(Object.entries(catalog.components).reverse()),
  };
  expect(formatCatalogMarkdown(reordered)).toBe(formatCatalogMarkdown(catalog));
  expect(formatCatalogMarkdown(catalog)).toMatchSnapshot();
});
