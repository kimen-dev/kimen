// @spec:301-catalog-host-options
import { catalogData, createCatalog } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { catalogPrompt, uiSpecJsonSchema, uiSpecTool } from '../src/index.js';
import {
  restrictCatalog,
  uiSpecJsonSchema as hostSchema,
  uiSpecTool as hostTool,
} from '../src/compact.js';
import { catalogPrompt as hostPrompt } from '../src/prop-aware-prompt.js';

function narrowChip() {
  const chip = catalogData.components['ki-chip'];
  return restrictCatalog(catalogData, {
    'ki-chip': {
      ...chip,
      props: { ...chip.props, type: { ...chip.props.type, values: ['assist'] } },
    },
  });
}

it.each([
  [catalogPrompt, '@kimen/emitter/prompt'],
  [uiSpecJsonSchema, '@kimen/emitter/compact'],
  [uiSpecTool, '@kimen/emitter/compact'],
] as const)('S11 routes a restricted catalog to %s', (derive, entry) => {
  const catalog = narrowChip();
  const result = derive(catalog);
  expect(result).toMatchObject({
    ok: false,
    issues: [
      {
        code: 'restricted-catalog',
        path: 'catalog.restricted',
      },
    ],
  });
  expect(result.issues[0]?.message).toContain(entry);
});

it.each([
  [catalogPrompt, '@kimen/emitter/prompt'],
  [uiSpecJsonSchema, '@kimen/emitter/compact'],
  [uiSpecTool, '@kimen/emitter/compact'],
] as const)('S11 routes closed tree derivation to the matching subpath', (derive, entry) => {
  const options = { components: ['ki-card'], closedTree: true } as const;
  const result = derive(catalogData, options);
  expect(result).toMatchObject({
    ok: false,
    issues: [
      {
        code: 'invalid-option',
        path: 'options.closedTree',
      },
    ],
  });
  expect(result.issues[0]?.message).toContain(entry);
});

it('S11 rejects the marker before inspecting component entries', () => {
  const catalog = {
    ...narrowChip(),
    get components(): never {
      throw new Error('The root must check the marker before reading components');
    },
  };
  expect(catalogPrompt(catalog).ok).toBe(false);
  expect(uiSpecJsonSchema(catalog).ok).toBe(false);
  expect(uiSpecTool(catalog).ok).toBe(false);
});

it.each(['draft-2020-12', 'openai-strict'] as const)(
  'S11 offers restricted catalogs and tools from the subpaths for %s',
  (target) => {
    const catalog = narrowChip();
    const schema = hostSchema(catalog, { target });
    const tool = hostTool(catalog, { target });
    expect(schema.ok && JSON.stringify(schema.artifact)).toContain('"enum":["assist"]');
    expect(tool.ok && tool.artifact.inputSchema).toEqual(schema.ok && schema.artifact);
    const prompt = hostPrompt(catalog, { verbosity: 'compact' });
    expect(prompt.ok && prompt.artifact).not.toContain('removable input');
  },
);

it('S11 keeps the restriction when registration extends the marked catalog', () => {
  const extra = {
    tag: 'extra-card',
    description: 'Shows extra details.',
    whenToUse: 'Show more details.',
    whenNotToUse: 'The current view has enough detail.',
    props: {},
    slots: {},
    events: {},
  };
  const result = createCatalog({ components: { 'extra-card': extra } }, { extend: narrowChip() });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  expect(catalogPrompt(result.catalog)).toMatchObject({
    ok: false,
    issues: [{ code: 'restricted-catalog', path: 'catalog.restricted' }],
  });
});

it.each(['prop', 'enum', 'plot'] as const)(
  'S11 rejects an unmarked catalog structurally narrowed by %s',
  (restriction) => {
    const { 'ki-card': card, 'ki-chip': chip, 'ki-chart': chart } = catalogData.components;
    const withoutHref = Object.fromEntries(
      Object.entries(card.props).filter(([name]) => name !== 'href'),
    );
    const components = {
      prop: { 'ki-card': { ...card, props: withoutHref } },
      enum: {
        'ki-chip': {
          ...chip,
          props: { ...chip.props, type: { ...chip.props.type, values: ['assist'] } },
        },
      },
      plot: {
        'ki-chart': {
          ...chart,
          props: { ...chart.props, type: { ...chart.props.type, values: ['histogram'] } },
        },
      },
    }[restriction];
    const catalog = { ...catalogData, components };
    for (const derive of [catalogPrompt, uiSpecJsonSchema, uiSpecTool]) {
      expect(derive(catalog)).toMatchObject({
        ok: false,
        issues: [{ code: 'restricted-catalog' }],
      });
    }
  },
);

function rebuildCatalog(catalog: ReturnType<typeof restrictCatalog>) {
  const { catalogSchemaVersion, components, elementsVersion } = catalog;
  return { catalogSchemaVersion, components, elementsVersion };
}

it('S11 classifies a catalog rebuilt from public fields', () => {
  const catalog = rebuildCatalog(narrowChip());
  expect(catalogPrompt(catalog)).toMatchObject({
    ok: false,
    issues: [{ code: 'restricted-catalog' }],
  });
});

it('S11 extending an unmarked restriction preserves it', () => {
  const result = createCatalog(
    {
      components: {
        'host-status': {
          tag: 'host-status',
          description: 'Shows a status.',
          whenToUse: 'Show a status.',
          whenNotToUse: 'Use a different component for metrics.',
          props: { mode: { type: 'enum', values: ['legacy', 'current'], description: 'Mode.' } },
          slots: {},
          events: {},
        },
      },
    },
    { extend: rebuildCatalog(narrowChip()) },
  );
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  expect(uiSpecTool(result.catalog)).toMatchObject({
    ok: false,
    issues: [{ code: 'restricted-catalog' }],
  });
});

it('S11 rejects a throwing accessor without evaluating it', () => {
  let reads = 0;
  const catalog = {
    catalogSchemaVersion: catalogData.catalogSchemaVersion,
    get components(): never {
      reads += 1;
      throw new Error('not plain catalog data');
    },
  };
  expect(catalogPrompt(catalog)).toMatchObject({
    ok: false,
    issues: [{ code: 'malformed-catalog' }],
  });
  expect(reads).toBe(0);
});
