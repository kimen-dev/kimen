import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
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

const candidates = {
  'ki-note': {
    slotNames: { icon: { name: 'iconSlot', reason: 'The icon prop keeps its React name.' } },
  },
  'ki-details': {
    slotNames: {
      summary: { name: 'summarySlot', reason: 'The summary prop keeps its React name.' },
    },
  },
  'ki-toast': { portableDeclaration: 'components/ki-toast/ki-toast.timing.d.ts' },
  'ki-drawer': {
    cancellableEvents: {
      'ki-close': {
        reason: 'Web close can be vetoed.',
        firesWhen: 'Before dismissal. Return false to keep the drawer open.',
      },
    },
  },
};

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
    portableDeclaration: `components/${tag}/${tag}.d.ts`,
    ...candidates[tag],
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

it('generates and typechecks every wave contract or records its precise native adaptation', () => {
  const wave = read(`${specPath}/spec.md`).split('## Wave plan')[1];
  const tags = [...wave.matchAll(/^\| `(ki-[\w-]+)` \|/gmu)].map((match) => match[1]);
  expect(tags).toHaveLength(118);
  expect(new Set(tags).size).toBe(tags.length);
  const documented = [
    ...read(`${specPath}/plan.md`).matchAll(/^\| `(ki-[\w-]+)` \| `([^`]+)` \|/gmu),
  ].map(([, tag, message]) => [tag, message]);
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
  expect(actual.sort()).toEqual(documented.sort());
}, 15_000);
