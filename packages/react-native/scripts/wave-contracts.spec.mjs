import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { build } from 'esbuild';
import ts from 'typescript';
import { expect, it } from 'vitest';

import { generateContract } from './native-contract.mjs';
import { nativeRoot, workspace } from './shared-logic.mjs';

const read = (file) => readFileSync(join(workspace, file), 'utf8');
const readJson = (file) => JSON.parse(read(file));
const specPath = 'specs/277-react-native-foundation';
const cem = readJson('packages/elements/generated/custom-elements.json');
const docs = readJson('packages/elements/generated/docs.json');
const nativeManifest = readJson('packages/react-native/native-components.json');
const definitionByTag = new Map(
  cem.modules.flatMap(({ declarations = [] }) =>
    declarations.map((definition) => [definition.tagName, definition]),
  ),
);

function auditEntry(tag) {
  if (Object.hasOwn(nativeManifest, tag)) return nativeManifest[tag];
  const definition = definitionByTag.get(tag);
  const members = [
    ...(definition.cssParts ?? []).map(({ name }) => `part:${name}`),
    ...(definition.cssProperties ?? []).map(({ name }) => `css:${name}`),
    ...(definition.members ?? [])
      .filter(({ kind, privacy }) => kind === 'method' && privacy === 'public')
      .map(({ name }) => `method:${name}`),
  ];
  return {
    status: 'planned',
    exclusions: members.length
      ? [{ members, reason: 'Browser-specific members in the wave audit.' }]
      : [],
  };
}

function checkTypes(sources) {
  const options = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    exactOptionalPropertyTypes: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ['lib.es2022.d.ts'],
    types: [],
  };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, languageVersion, ...rest) =>
    sources.has(file)
      ? ts.createSourceFile(file, sources.get(file), languageVersion)
      : original(file, languageVersion, ...rest);
  const program = ts.createProgram([...sources.keys()], options, host);
  return ts
    .getPreEmitDiagnostics(program)
    .map(({ file, messageText }) => [
      file ? basename(file.fileName, '.ts').slice('__wave-'.length) : 'TypeScript',
      ts.flattenDiagnosticMessageText(messageText, ' '),
    ]);
}

it('generates and typechecks all 118 wave contracts without browser types', () => {
  const wave = read(`${specPath}/spec.md`).split('## Wave plan')[1];
  const tags = [...wave.matchAll(/^\| `(ki-[\w-]+)` \|/gmu)].map((match) => match[1]);
  expect(tags).toHaveLength(118);
  expect(new Set(tags).size).toBe(tags.length);
  const sources = new Map();
  const actual = [];
  for (const tag of tags) {
    try {
      const result = generateContract(cem, docs, { [tag]: auditEntry(tag) });
      sources.set(join(nativeRoot, 'src/generated', `__wave-${tag}.ts`), result[tag]);
    } catch (error) {
      actual.push([tag, error.message.replaceAll(new RegExp(`^${tag}: `, 'gu'), '')]);
    }
  }
  actual.push(...checkTypes(sources));
  expect(actual).toEqual([]);
  expect(sources.size).toBe(tags.length);
}, 15_000);

it('accepts a legacy NativeComponentTokens consumer without overlay projections', () => {
  const sources = new Map([
    [
      join(nativeRoot, 'src/generated', '__overlay-token-compatibility.ts'),
      `
      import type { NativeComponentTokens } from './theme-types.js';
      type OverlayKey = Extract<keyof NativeComponentTokens, \`ki-dialog-confirm-\${string}\` | 'ki-drawer-footer-divider-width' | 'ki-notification-center-panel-border' | 'ki-notification-center-panel-border-width' | 'ki-notification-center-panel-shadow'>;
      declare const legacy: Omit<NativeComponentTokens, OverlayKey>;
      export const tokens: NativeComponentTokens = legacy;
      `,
    ],
  ]);
  expect(checkTypes(sources)).toEqual([]);
});

it('accepts a legacy NativeComponentTokens consumer without the quaternary hover additions', () => {
  const sources = new Map([
    [
      join(nativeRoot, 'src/generated', '__wave-token-compatibility.ts'),
      `
      import type { NativeComponentTokens } from './theme-types.js';
      type HoverKey = \`ki-button-quaternary-\${string}hover-\${string}\`;
      type Previous = Omit<NativeComponentTokens, HoverKey>;
      declare const legacy: Previous;
      export const tokens: NativeComponentTokens = legacy;
      export const rest: string = tokens['ki-button-quaternary-neutral-rest-bg'];
      export const hover: string | undefined = tokens['ki-button-quaternary-neutral-hover-bg'];
    `,
    ],
  ]);
  expect(checkTypes(sources)).toEqual([]);
});

async function loadContract(source) {
  const {
    outputFiles: [file],
  } = await build({
    stdin: {
      contents: source,
      resolveDir: join(nativeRoot, 'src/generated'),
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    write: false,
  });
  return import(`data:text/javascript;base64,${Buffer.from(file.contents).toString('base64')}`);
}

it('resolves fresh omitted checkbox selections and keeps caller-owned selections', async () => {
  const tag = 'ki-checkbox-group';
  const contracts = generateContract(cem, docs, { [tag]: auditEntry(tag) });
  const { resolveKiCheckboxGroupProps } = await loadContract(contracts[tag]);
  const props = { label: 'Options' };
  const initial = resolveKiCheckboxGroupProps(props).value;
  expect(initial).toEqual([]);
  initial.push('first');
  expect(resolveKiCheckboxGroupProps(props).value).toEqual([]);
  const selected = ['chosen'];
  expect(resolveKiCheckboxGroupProps({ ...props, value: selected }).value).toBe(selected);
});

it('preserves the toast reset signal in the generated resolver', async () => {
  const tag = 'ki-toast';
  const contracts = generateContract(cem, docs, { [tag]: auditEntry(tag) });
  const { resolveKiToastProps } = await loadContract(contracts[tag]);
  expect(resolveKiToastProps({}).dismissed).toBeUndefined();
  expect(resolveKiToastProps({ dismissed: false }).dismissed).toBe(false);
  expect(resolveKiToastProps({}).dismissible).toBe(true);
  expect(resolveKiToastProps({ dismissible: false }).dismissible).toBe(false);
  expect(contracts[tag]).toMatch(/@defaultValue false\s+\*\/\s+dismissed\?: boolean/u);
});

it.each([[null], [''], [[]], [{ dismissed: null }]])(
  'verification 6 rejects a malformed preserveOmitted map %j',
  (preserveOmitted) => {
    const tag = 'ki-toast';
    expect(() =>
      generateContract(cem, docs, { [tag]: { ...auditEntry(tag), preserveOmitted } }),
    ).toThrow(/ki-toast: invalid omitted prop adaptation/u);
  },
);

it('verification 6 rejects a non-string cancellable request callback', () => {
  const tag = 'ki-dialog';
  const entry = auditEntry(tag);
  expect(() =>
    generateContract(cem, docs, {
      [tag]: {
        ...entry,
        cancellableEvents: {
          'ki-close': {
            ...entry.cancellableEvents['ki-close'],
            requestCallback: ['onKiRequestClose'],
          },
        },
      },
    }),
  ).toThrow('ki-dialog: invalid cancellable event adaptation ki-close');
});

it.each(['View', 'RefObject<unknown>', 'ComponentRef<never>'])(
  'verification 6 requires an emitted import for %s',
  (type) => {
    const tag = 'ki-toast';
    expect(() =>
      generateContract(cem, docs, {
        [tag]: {
          ...auditEntry(tag),
          nativeTypes: {
            'prop:heading': { source: 'string | undefined', type, reason: 'Reviewed fixture.' },
          },
        },
      }),
    ).toThrow(/portable declaration lacks/u);
  },
);

it('rejects native adaptations if the reviewed web default or payload changes', () => {
  const cases = [
    [
      'ki-checkbox-group',
      {
        dependentDefaults: {
          value: { source: 'this.oldDefault', value: [], reason: 'Reviewed fixture.' },
        },
      },
      'invalid dependent default adaptation value',
    ],
    [
      'ki-form',
      {
        nativeTypes: {
          'event:ki-submit': {
            source: 'CustomEvent<OldSubmission>',
            type: '{ values: string[] }',
            reason: 'Reviewed fixture.',
          },
        },
      },
      'invalid native type adaptation event:ki-submit',
    ],
    [
      'ki-toast',
      { preserveOmitted: { dismissed: { source: 'true', reason: 'Reviewed fixture.' } } },
      'invalid omitted prop adaptation dismissed',
    ],
  ];
  for (const [tag, adaptation, error] of cases) {
    expect(() =>
      generateContract(cem, docs, { [tag]: { ...auditEntry(tag), ...adaptation } }),
    ).toThrow(error);
  }
});

it('overrides one native payload without dropping its sibling mappings', () => {
  const tag = 'ki-tree-item';
  const contracts = generateContract(cem, docs, {
    [tag]: {
      ...auditEntry(tag),
      nativeTypes: {
        'event:ki-expand': {
          source: 'CustomEvent<{ item: HTMLKiTreeItemElement }>',
          type: '{ expandedItem: string }',
          reason: 'Single-member override fixture.',
        },
      },
    },
  });
  expect(contracts[tag]).toContain('onKiExpand?: (detail: { expandedItem: string }) => void');
  expect(contracts[tag]).toContain('onKiCollapse?: (detail: { item: { key: string } }) => void');
  expect(contracts[tag]).toContain('onKiLoad?: (detail: { item: { key: string } }) => void');
});

it('keeps catalog-only link requirements out of the React Native props', () => {
  const tag = 'ki-link';
  const contracts = generateContract(cem, docs, { [tag]: auditEntry(tag) });
  expect(contracts[tag]).toContain('href?: string | undefined;');
  expect(contracts[tag]).toContain('externalLabel: "(opens in a new tab)"');
});

it('accepts a labeled sparkline without catalog-only copy', () => {
  const tag = 'ki-sparkline';
  const contracts = generateContract(cem, docs, { [tag]: auditEntry(tag) });
  const source =
    contracts[tag] + "resolveKiSparklineProps({ label: 'Weekly usage', values: [1, 2] });";
  expect(
    checkTypes(new Map([[join(nativeRoot, 'src/generated', '__wave-ki-sparkline.ts'), source]])),
  ).toEqual([]);
});

it('accepts defaults on web-compatible meter and calendar-event calls', () => {
  const entries = Object.fromEntries(
    ['ki-meter', 'ki-calendar-event'].map((tag) => [tag, auditEntry(tag)]),
  );
  const contracts = generateContract(cem, docs, entries);
  const calls = {
    'ki-meter': "resolveKiMeterProps({ label: 'Usage' });",
    'ki-calendar-event': "resolveKiCalendarEventProps({ eventId: 'release' });",
  };
  expect(
    checkTypes(
      new Map(
        Object.entries(contracts).map(([tag, source]) => [
          join(nativeRoot, 'src/generated', `__wave-${tag}.ts`),
          source + calls[tag],
        ]),
      ),
    ),
  ).toEqual([]);
});

it('generates the Display link and Data call shapes together from the landed manifest', () => {
  const calls = {
    'ki-link': 'resolveKiLinkProps({});',
    'ki-sparkline': "resolveKiSparklineProps({ label: 'Weekly usage', values: [1, 2] });",
    'ki-meter': "resolveKiMeterProps({ label: 'Usage' });",
    'ki-calendar-event': "resolveKiCalendarEventProps({ eventId: 'release' });",
  };
  const entries = Object.fromEntries(
    Object.keys(calls).map((tag) => {
      expect(nativeManifest[tag]?.status).toBe('landed');
      return [tag, nativeManifest[tag]];
    }),
  );
  const contracts = generateContract(cem, docs, entries);
  expect(
    checkTypes(
      new Map(
        Object.entries(contracts).map(([tag, source]) => [
          join(nativeRoot, 'src/generated', `__integration-${tag}.ts`),
          source + calls[tag],
        ]),
      ),
    ),
  ).toEqual([]);
});

it('records the shared weekday resolver and opt-in native validation', () => {
  const spec = read('specs/288-react-native-data-leaf/spec.md');
  const decision = spec.match(/## Weekday lookup and web parity\n([\s\S]*?)(?=\n## )/u)?.[1];
  expect(decision).toContain('CLDR 49');
  expect(decision).toContain('registerLocaleSubdivisions()');
});

it('093 S4–S6 and 114 S3 document the native relative formatter requirement', () => {
  const section = read('packages/react-native/README.md')
    .split('\n## Data and time views\n')[1]
    ?.split('\n## ')[0];
  expect(section).toMatch(/`KiRelativeTime` and `KiTimelineItem` use `Intl\.RelativeTimeFormat`/u);
  expect(section).toMatch(/Hermes[^\n]*localized absolute date[^\n]*`numeric`[^\n]*`sync`/u);
});

it('records the iOS Fabric focus limitation for ButtonGroup and standalone Tooltip', () => {
  const buttonGroup = read('specs/284-react-native-navigation/spec.md')
    .split(/^### /mu)
    .find((section) => section.startsWith('ki-button-group\n'));
  const tooltip = read('specs/282-react-native-overlay-primitives/spec.md')
    .split(/^### /mu)
    .find((section) => section.startsWith('ki-tooltip\n'));
  expect(buttonGroup).toMatch(/^\| S10 \| Adapted \| .*iOS.*enableImperativeFocus/mu);
  expect(tooltip).toMatch(/^\| S4 \| Adapted \| .*iOS.*enableImperativeFocus/mu);
  expect(tooltip).toMatch(/^\| S6 \| Adapted \| .*iOS.*enableImperativeFocus/mu);
});
