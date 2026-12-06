// @spec:301-catalog-host-options
import { runInNewContext } from 'node:vm';
import { catalogData, createCatalog, validateUiSpec } from '@kimen/catalog';
import { animationCatalog } from '@kimen/catalog/animation';
import { expect, it, vi } from 'vitest';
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

function rebuildCatalog(catalog: ReturnType<typeof restrictCatalog>) {
  const { catalogSchemaVersion, components, elementsVersion, restricted } = catalog;
  return { catalogSchemaVersion, components, elementsVersion, ...(restricted && { restricted }) };
}

const rootDerivations = [
  [catalogPrompt, 'prompt'],
  [uiSpecJsonSchema, 'compact'],
  [uiSpecTool, 'compact'],
] as const;

function expectUnverifiedCatalog(
  catalog: ReturnType<typeof restrictCatalog> & { readonly metadata?: unknown },
  options?: { components: readonly string[] },
) {
  for (const [derive, subpath] of rootDerivations) {
    const outcome = derive(catalog, options);
    expect(outcome).toMatchObject({
      ok: false,
      issues: [{ code: 'malformed-catalog', path: 'catalog' }],
    });
    expect(outcome.issues[0]?.message).toContain(`@kimen/emitter/${subpath}`);
  }
}

it('S13 refuses a reconstructed chart with a hand-narrowed plot contract', () => {
  const narrowed = restrictCatalog(catalogData, {
    'ki-chart': {
      ...catalogData.components['ki-chart'],
      props: {
        ...catalogData.components['ki-chart'].props,
        type: { ...catalogData.components['ki-chart'].props.type, values: ['histogram'] },
      },
    },
  });
  const candidate = {
    catalogSchemaVersion: narrowed.catalogSchemaVersion,
    components: narrowed.components,
  };
  for (const [derive, subpath] of rootDerivations) {
    const outcome = derive(candidate);
    expect(outcome).toMatchObject({
      ok: false,
      issues: [{ code: 'restricted-catalog' }],
    });
    expect(outcome.issues[0]?.message).toContain(`@kimen/emitter/${subpath}`);
  }
  expectUnverifiedCatalog(structuredClone(candidate));
});

it('S13 routes a standalone histogram registration to artifacts that advertise only its plots', () => {
  const chart = catalogData.components['ki-chart'];
  const registration = createCatalog({
    components: {
      'ki-chart': {
        ...chart,
        props: { ...chart.props, type: { ...chart.props.type, values: ['histogram'] } },
      },
    },
  });
  if (!registration.ok) throw new Error(JSON.stringify(registration.issues));
  const { catalog } = registration;
  const validate = (type: string) =>
    validateUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-chart',
          props: {
            type,
            heading: 'Runs',
            description: 'Daily runs',
            data: { rows: [{ runs: 1 }] },
            x: { field: 'runs', type: 'quantitative' },
          },
        },
      },
      { catalog },
    );
  expect(validate('histogram').ok).toBe(true);
  expect(validate('heatmap').ok).toBe(false);
  for (const [derive, subpath] of rootDerivations) {
    const outcome = derive(catalog);
    expect(outcome).toMatchObject({ ok: false, issues: [{ code: 'restricted-catalog' }] });
    expect(outcome.issues[0]?.message).toContain(`@kimen/emitter/${subpath}`);
  }
  const schema = JSON.stringify(hostSchema(catalog));
  expect(schema).toContain('"const":"histogram"');
  expect(schema).not.toContain('"const":"heatmap"');
});

it('S13 checks the component map again when a previously accepted catalog is edited', () => {
  const candidate: ReturnType<typeof restrictCatalog> = { ...catalogData };
  for (const [derive] of rootDerivations) {
    expect(derive(candidate, { components: ['ki-chart'] }).ok).toBe(true);
  }
  const narrowed = narrowChip().components['ki-chip'];
  expect(narrowed).toBeDefined();
  if (!narrowed) return;
  Object.defineProperty(candidate, 'components', {
    value: Object.defineProperty({}, 'ki-chip', { value: narrowed }),
  });
  expectUnverifiedCatalog(candidate, { components: ['ki-chip'] });
});

it('S12 declines a proxy around a known catalog without calling its read trap', () => {
  const read = vi.fn(() => narrowChip().components);
  const candidate = new Proxy(
    { ...catalogData },
    {
      get(target, key, receiver) {
        return key === 'components' ? read() : (Reflect.get(target, key, receiver) as unknown);
      },
    },
  );
  expectUnverifiedCatalog(candidate, { components: ['ki-chip'] });
  expect(read).not.toHaveBeenCalled();
});

it('S12 does not read an inherited restriction marker on an issued catalog', () => {
  const inherited = vi.fn(() => true);
  const prior = Object.getOwnPropertyDescriptor(Object.prototype, 'restricted');
  Object.defineProperty(Object.prototype, 'restricted', { configurable: true, get: inherited });
  let available: boolean[];
  try {
    available = rootDerivations.map(
      ([derive]) => derive(catalogData, { components: ['ki-card'] }).ok,
    );
  } finally {
    if (prior) Object.defineProperty(Object.prototype, 'restricted', prior);
    else Reflect.deleteProperty(Object.prototype, 'restricted');
  }
  expect(inherited).not.toHaveBeenCalled();
  expect(available).toEqual([true, true, true]);
});

it('S13 refuses a rebuilt narrowed registration even after another registration extends it', () => {
  const tag = 'host-status';
  const entry = {
    tag,
    description: 'Shows a status.',
    whenToUse: 'Show a status.',
    whenNotToUse: 'Use a different component for metrics.',
    props: { mode: { type: 'enum' as const, values: ['legacy', 'current'], description: 'Mode.' } },
    slots: {},
    events: {},
  };
  const registered = createCatalog({ components: { [tag]: entry } });
  if (!registered.ok) throw new Error(JSON.stringify(registered.issues));
  const narrowed = {
    catalogSchemaVersion: registered.catalog.catalogSchemaVersion,
    components: {
      [tag]: { ...entry, props: { mode: { ...entry.props.mode, values: ['current'] } } },
    },
  };
  expectUnverifiedCatalog(narrowed);
  expect(hostSchema(narrowed).ok).toBe(true);

  const extraTag = 'host-note';
  const extension = createCatalog(
    { components: { [extraTag]: { ...entry, tag: extraTag } } },
    {
      extend: narrowed,
    },
  );
  if (!extension.ok) throw new Error(JSON.stringify(extension.issues));
  expectUnverifiedCatalog(extension.catalog);
});

it.each(['component map', 'restriction marker'])(
  'S13 ignores a late %s when registering against a captured base',
  (late) => {
    const { catalogSchemaVersion, components } = narrowChip();
    const readMap = vi.fn();
    const base = new Proxy(
      { catalogSchemaVersion, components: { ...components } },
      {
        getOwnPropertyDescriptor(target, key) {
          if (key === 'restricted' && late === 'restriction marker' && readMap.mock.calls.length) {
            return { configurable: true, enumerable: true, value: true };
          }
          const descriptor = Reflect.getOwnPropertyDescriptor(target, key);
          if (key !== 'components' || !descriptor) return descriptor;
          readMap();
          return readMap.mock.calls.length > 1 && late === 'component map'
            ? { ...descriptor, value: components }
            : descriptor;
        },
      },
    );
    const extension = createCatalog(
      { components: { 'host-note': { ...catalogData.components['ki-card'], tag: 'host-note' } } },
      { extend: base },
    );
    if (!extension.ok) throw new Error(JSON.stringify(extension.issues));
    expectUnverifiedCatalog(extension.catalog);
    expect(readMap).toHaveBeenCalledTimes(1);
  },
);

const copies = [
  ['spread', (catalog: ReturnType<typeof restrictCatalog>) => ({ ...catalog })],
  ['structured clone', structuredClone<ReturnType<typeof restrictCatalog>>],
  [
    'JSON',
    (catalog: ReturnType<typeof restrictCatalog>) =>
      JSON.parse(JSON.stringify(catalog)) as ReturnType<typeof restrictCatalog>,
  ],
  ['public fields', rebuildCatalog],
] as const;

it.each(copies)('S11 redirects a restricted catalog copied using %s', (_form, copy) => {
  const catalog = copy(narrowChip());
  for (const [derive, subpath] of [
    [catalogPrompt, 'prompt'],
    [uiSpecJsonSchema, 'compact'],
    [uiSpecTool, 'compact'],
  ] as const) {
    const result = derive(catalog);
    expect(result).toMatchObject({
      ok: false,
      issues: [{ code: 'restricted-catalog' }],
    });
    expect(result.issues[0]?.message).toContain(`@kimen/emitter/${subpath}`);
  }
  expect(hostPrompt(catalog)).toEqual(hostPrompt(narrowChip()));
  expect(hostSchema(catalog)).toEqual(hostSchema(narrowChip()));
});

it('S11 copies an Animation restriction for derivation and retains its local validator', () => {
  const tag = 'ki-scene-agent-loop';
  const entry = animationCatalog.components[tag];
  if (!entry) throw new Error('Missing Animation catalog entry');
  const catalog = restrictCatalog(animationCatalog, { [tag]: entry });
  const copy = structuredClone(catalog);
  expect(catalog.components[tag]?.props.spec?.scene?.issues).toBe(entry.props.spec?.scene?.issues);
  expect(catalogPrompt(copy).ok).toBe(false);
  expect(hostPrompt(copy)).toEqual(hostPrompt(catalog));
  expect(hostSchema(copy)).toEqual(hostSchema(catalog));
});

it('S11 S12 derives from the issued Animation envelope and its copy and rejects a proxy', () => {
  const options = { components: ['ki-scene-agent-loop'] };
  const copy = { ...animationCatalog };
  for (const [derive] of rootDerivations) {
    const original = derive(animationCatalog, options);
    expect(original.ok).toBe(true);
    expect(derive(copy, options)).toEqual(original);
  }
  expectUnverifiedCatalog(new Proxy(copy, {}), options);
  expect(
    structuredClone(copy).components['ki-scene-agent-loop']?.props.spec?.scene?.schema,
  ).toEqual(animationCatalog.components['ki-scene-agent-loop']?.props.spec?.scene?.schema);
});

it.each([catalogData, animationCatalog])(
  'S11 accepts a shallow copy with clone-safe host metadata',
  (catalog) => {
    const copy = {
      ...catalog,
      metadata: { paths: ['workspace'], labels: new Map([['role', 'host']]) },
    };
    const options = { components: ['ki-card'] };
    for (const [derive] of rootDerivations) {
      expect(derive(catalog, options).ok).toBe(true);
      expect(derive(copy, options)).toEqual(derive(catalog, options));
    }
  },
);

it('S12 declines metadata with a nested accessor without reading it', () => {
  const read = vi.fn(() => 'unexpected');
  const item = Object.defineProperty({}, 'label', { enumerable: true, get: read });
  expectUnverifiedCatalog({ ...catalogData, metadata: new Set([item]) });
  expect(read).not.toHaveBeenCalled();
});

it.each(['new Map([["label", item]])', 'new Set([item])'])(
  'S12 declines foreign collection metadata %s without reading its contents',
  (source) => {
    const read = vi.fn(() => 'unexpected');
    const item = Object.defineProperty({}, 'label', { enumerable: true, get: read });
    const metadata: unknown = runInNewContext(source, { item });
    expectUnverifiedCatalog({ ...catalogData, metadata }, { components: ['ki-card'] });
    expect(read).not.toHaveBeenCalled();
  },
);

it('S11 restrictCatalog owns and freezes the copied data', () => {
  const entry = catalogData.components['ki-chip'];
  const values = ['assist'];
  const components = {
    'ki-chip': { ...entry, props: { ...entry.props, type: { ...entry.props.type, values } } },
  };
  const catalog = restrictCatalog(catalogData, components);
  values.push('input');
  expect(catalog.components['ki-chip']?.props.type?.values).toEqual(['assist']);
  expect(Object.isFrozen(catalog)).toBe(true);
  expect(Object.isFrozen(catalog.components)).toBe(true);
  expect(Object.isFrozen(catalog.components['ki-chip']?.props.type?.values)).toBe(true);
  expect(Object.getOwnPropertyDescriptor(catalog, 'restricted')).toMatchObject({
    value: true,
    enumerable: true,
  });
});

it.each([
  ['original', (catalog: ReturnType<typeof restrictCatalog>) => catalog],
  ['public fields', rebuildCatalog],
] as const)('S11 accepts a host registration using %s', (_form, copy) => {
  const result = createCatalog({
    components: {
      'ki-card': {
        tag: 'ki-card',
        description: 'Shows a status.',
        whenToUse: 'Show a status.',
        whenNotToUse: 'Use a different component for metrics.',
        props: { mode: { type: 'enum', values: ['legacy', 'current'], description: 'Mode.' } },
        slots: {},
        events: {},
      },
    },
  });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  for (const derive of [catalogPrompt, uiSpecJsonSchema, uiSpecTool]) {
    expect(derive(copy(result.catalog)).ok).toBe(true);
  }
});

it.each(['revoked', 'throwing version'] as const)('S12 reports a %s proxy as malformed', (kind) => {
  const revoked = Proxy.revocable(catalogData, {});
  revoked.revoke();
  const catalog =
    kind === 'revoked'
      ? revoked.proxy
      : new Proxy(catalogData, {
          get(target, key, receiver) {
            if (key === 'catalogSchemaVersion') throw new Error('inaccessible catalog version');
            const value: unknown = Reflect.get(target, key, receiver);
            return value;
          },
        });
  for (const derive of [catalogPrompt, uiSpecJsonSchema, uiSpecTool]) {
    expect(derive(catalog)).toMatchObject({
      ok: false,
      issues: [{ code: 'malformed-catalog', path: 'catalog' }],
    });
  }
});

it.each(['top-level', 'nested'] as const)(
  'S12 rejects a %s throwing accessor without evaluating it',
  (location) => {
    let reads = 0;
    const failRead = (): never => {
      reads += 1;
      throw new Error('not plain catalog data');
    };
    const entry = catalogData.components['ki-chip'];
    const catalog =
      location === 'top-level'
        ? {
            ...catalogData,
            get components(): never {
              return failRead();
            },
          }
        : {
            ...catalogData,
            components: {
              'ki-chip': {
                ...entry,
                get props(): never {
                  return failRead();
                },
              },
            },
          };
    for (const derive of [catalogPrompt, uiSpecJsonSchema, uiSpecTool]) {
      expect(derive(catalog)).toMatchObject({
        ok: false,
        issues: [{ code: 'malformed-catalog', path: 'catalog' }],
      });
    }
    expect(reads).toBe(0);
  },
);

it('S12 rejects a symbol-keyed accessor before any root derivation reads it', () => {
  let reads = 0;
  const values = Object.defineProperty(['assist'], Symbol.iterator, {
    get(): never {
      reads += 1;
      throw new Error('inaccessible enum iterator');
    },
  });
  const chip = catalogData.components['ki-chip'];
  const catalog = {
    ...catalogData,
    components: {
      'ki-chip': { ...chip, props: { ...chip.props, type: { ...chip.props.type, values } } },
    },
  };
  const results = [catalogPrompt, uiSpecJsonSchema, uiSpecTool].map((derive) => derive(catalog));
  expect(reads).toBe(0);
  for (const result of results) {
    expect(result).toMatchObject({
      ok: false,
      issues: [{ code: 'malformed-catalog', path: 'catalog' }],
    });
  }
});

it('S11 root derivations check issued catalogs, restrictions and copies the same way', () => {
  const registered = createCatalog(
    {
      components: {
        'host-note': {
          tag: 'host-note',
          description: 'Shows a note.',
          whenToUse: 'Present a note.',
          whenNotToUse: 'Use a different component for actions.',
          props: {},
          slots: {},
          events: {},
        },
      },
    },
    { extend: catalogData },
  );
  if (!registered.ok) throw new Error(JSON.stringify(registered.issues));
  const options = { components: ['ki-card'] };
  const restricted = narrowChip();
  const derives = [catalogPrompt, uiSpecJsonSchema, uiSpecTool];
  const walk = vi.spyOn(globalThis, 'structuredClone');
  try {
    for (const derive of derives) {
      expect(derive({ ...catalogData }, options).ok).toBe(true);
    }
    expect(walk).toHaveBeenCalledTimes(derives.length);
    walk.mockClear();
    for (const verified of [catalogData, registered.catalog]) {
      for (const derive of derives) {
        expect(derive(verified, options).ok).toBe(true);
        expect(derive(verified, options).ok).toBe(true);
      }
    }
    for (const derive of derives) {
      expect(derive(restricted)).toMatchObject({
        ok: false,
        issues: [{ code: 'restricted-catalog' }],
      });
    }
    expect(walk).toHaveBeenCalledTimes(5 * derives.length);
  } finally {
    walk.mockRestore();
  }
});
