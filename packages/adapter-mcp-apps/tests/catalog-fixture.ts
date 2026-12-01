import { catalogData, NATIVE_PRIMITIVE_TAGS, type Catalog, type UiSpecNode } from '@kimen/catalog';

/**
 * The smallest spec node the catalog accepts for `tag`: every prop the
 * component contract requires, given a value of its declared type. Icons use
 * the named glyph the stock document includes.
 */
// Read through the published Catalog shape, where every constraint field is
// optional, instead of the literal type of the generated data.
const catalog: Catalog = catalogData;

const referenceIds: Readonly<Record<string, string>> = {
  'ki-button': 'sample-target',
  'ki-textarea': 'sample-editor',
};

const sampleProps: Readonly<Record<string, UiSpecNode['props']>> = {
  'ki-chart': {
    data: '{"rows":[{"stage":"Open","count":3}]}',
    x: '{"type":"ordinal","field":"stage"}',
    y: '{"type":"quantitative","field":"count"}',
  },
  'ki-calendar-event': { start: '2026-12-01' },
  'ki-data-table': {
    columns: '[{"key":"service","label":"Service"}]',
    rows: '[{"id":"billing","service":"Billing API"}]',
  },
  'ki-file-tree': { 'files-json': '[{"path":"src/main.ts"}]' },
  'ki-json-viewer': { json: '{"status":"Ready"}' },
  'ki-source': { 'source-id': 'sample-source', snippet: 'Local evidence for the sample.' },
  'ki-sparkline': { values: '1,2' },
  'ki-time-slot-picker': {
    'slots-json': '[{"start":"2026-12-01T10:00:00Z","available":true}]',
  },
  'ki-tour-step': { for: 'sample-target' },
  'ki-transcript': { segments: '[{"start":0,"end":2,"text":"Welcome"}]' },
  'ki-writing-assistant': { for: 'sample-editor' },
};

function minimalNode(tag: string): UiSpecNode {
  const props: Record<string, boolean | number | string> = {};
  for (const [name, constraint] of Object.entries(catalog.components[tag]?.props ?? {})) {
    if (constraint.required !== true) {
      continue;
    }
    if (constraint.type === 'number') {
      props[name] = constraint.minimum ?? 1;
    } else if (constraint.type === 'boolean') {
      props[name] = true;
    } else {
      props[name] = constraint.values?.[0] ?? 'Sample';
    }
  }
  // Glyph names come from the stock selection (spec 069 S14).
  if (tag === 'ki-icon') {
    props['name'] = 'circle-check';
  }
  if ('icon-name' in props) {
    props['icon-name'] = 'circle-check';
  }
  if (tag === 'ki-image') {
    // An informative image needs alt text; the decorative form needs none.
    props['decorative'] = true;
  }
  const id = referenceIds[tag];
  return {
    component: tag,
    props: { ...props, ...sampleProps[tag] },
    ...(id === undefined ? {} : { id }),
    ...(tag === 'ki-command' ? { slots: { '': ['Sample command'] } } : {}),
  };
}

export const catalogTags = Object.keys(catalogData.components).filter(
  (tag) => !NATIVE_PRIMITIVE_TAGS.includes(tag),
);

export const completeCatalogSpec = {
  actions: [],
  root: {
    component: 'ki-card',
    slots: { '': catalogTags.map(minimalNode) },
  },
  version: 1,
};
