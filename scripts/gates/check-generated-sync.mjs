#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  nativeThemeEntries,
  nativeThemeExports,
} from '../../packages/react-native/scripts/tokens/theme-entries.mjs';
import { themeRegistry } from '../../packages/tokens/style-dictionary.config.mjs';

// The token reference, the exported theme stylesheets, and the split sheets
// of spec 166: the core and one sheet per component directory, which is what
// the token build derives them from. The build writes no intermediate
// per-scheme files: a theme's two schemes are one stylesheet.
const componentTags = readdirSync(
  new URL('../../packages/elements/src/components/', import.meta.url),
  { withFileTypes: true },
)
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('ki-'))
  .map((entry) => entry.name)
  .sort();
const animationScenes = JSON.parse(
  readFileSync(
    new URL('../../packages/animation/generated/scene-descriptors.json', import.meta.url),
    'utf8',
  ),
);
const sceneTags = animationScenes.map(({ tag }) => tag).sort();
const animationTags = ['ki-explainer', ...sceneTags];
const optedInSceneIds = animationScenes
  .filter(({ optIn }) => optIn)
  .map(({ descriptor }) => descriptor.id)
  .sort();
const animationPackageSnapshots = ['adapter-a2ui', 'animation', 'catalog'].map(
  (name) => `changes/api/packages/${name}.json`,
);
const tokens = Object.freeze([
  'packages/elements/docs/tokens-reference.mdx',
  'packages/tokens/dist/css/base.css',
  'packages/tokens/dist/css/core.css',
  'packages/tokens/dist/css/ki-scene.css',
  ...componentTags.map((tag) => `packages/tokens/dist/css/${tag}.css`),
  'packages/tokens/dist/css/tokens.css',
  ...Object.keys(themeRegistry)
    .filter((name) => name !== 'onmars')
    .map((name) => `packages/tokens/dist/css/tokens.${name}.css`),
  'packages/tokens/generated/theme-checker-data.json',
]);
const catalog = Object.freeze([
  'packages/emitter/src/generated/prop-guidance.ts',
  'packages/catalog/src/generated/catalog-guidance.ts',
  'packages/catalog/src/generated/catalog-structure.ts',
  'packages/catalog/src/generated/catalog.ts',
  'packages/catalog/src/generated/chart-contract.ts',
  'packages/catalog/src/generated/file-tree-input.ts',
  'packages/catalog/src/generated/url-scheme.ts',
  'packages/catalog/src/generated/scenes/index.ts',
  'packages/catalog/src/generated/scenes/scene-definition.ts',
  'packages/catalog/src/generated/scenes/scene-validation.ts',
  ...[
    'explainer-validation.ts',
    'explainer.schema.json',
    'explainer.ts',
    'prop-guidance.ts',
    ...optedInSceneIds.flatMap((id) => [`${id}.schema.json`, `${id}.ts`]),
  ]
    .sort()
    .map((file) => `packages/catalog/src/generated/scenes/${file}`),
  'packages/adapter-a2ui/generated/animation-v1.json',
  'packages/adapter-a2ui/generated/animation-v1-v0.9.1.json',
  'packages/adapter-a2ui/generated/v1-v0.9.1.json',
  'packages/adapter-a2ui/generated/v1.json',
]);

/**
 * The per-component file lists derive from the committed Custom Elements
 * Manifest (spec 034, Art. I: one derivation source) — per-component modules
 * for the React and Vue wrappers, the proxies/accessors set for Angular, plus
 * the hand-written entry shells (tracked and clean like everything else
 * under the scopes; regeneration never touches them, so each group names
 * them in `handWritten` and `generatedOutputs` leaves them out) — and one
 * language-model document per component (spec 017).
 */
const wrapperTags = (() => {
  const manifest = JSON.parse(
    readFileSync(
      new URL('../../packages/elements/generated/custom-elements.json', import.meta.url),
      'utf8',
    ),
  );
  const tags = [];
  for (const module of manifest.modules ?? []) {
    for (const declaration of module.declarations ?? []) {
      if (declaration.customElement === true && typeof declaration.tagName === 'string') {
        tags.push(declaration.tagName);
      }
    }
  }
  if (tags.length === 0) {
    throw new Error('wrappers sync group: the custom-elements manifest lists no components');
  }
  return tags.sort();
})();

// One generated guide per GenUI package, named after its directory exactly
// as packages/elements/scripts/agent-surfaces.mjs names it (spec 017 FR-015).
const genUiGuides = JSON.parse(
  readFileSync(new URL('../../docs/genui-surfaces.json', import.meta.url), 'utf8'),
).packages.map(({ directory }) => `llms/${directory.split('/').filter(Boolean).at(-1)}.md`);

const siteFullSummary = 'llms-full.txt';
const publicApiDirectory = 'packages/elements/generated/public-api';

// Both indexes, their per-topic documents and the site's complete summary
// are committed. The package ships the documents, not the summary.
const surfaces = Object.freeze([
  'packages/animation/generated/custom-elements.json',
  'packages/animation/generated/docs.json',
  'packages/animation/generated/docs.d.ts',
  'packages/animation/generated/scene-descriptors.json',
  'packages/animation/generated/explainer.json',
  'packages/animation/generated/public-api/index.json',
  ...animationTags.map((tag) => `packages/animation/generated/public-api/components/${tag}.json`),
  ...animationTags.map((tag) => `packages/animation/loader/register/${tag}.js`),
  ...sceneTags.map((tag) => `packages/animation/src/components/${tag}/${tag}.tsx`),
  ...animationPackageSnapshots,
  'packages/animation/loader/index.js',
  'packages/animation/loader/index.d.ts',
  'packages/animation/src/components.d.ts',
  'packages/animation/src/scene-loaders.ts',
  'AGENTS.md',
  ...genUiGuides,
  siteFullSummary,
  'llms.txt',
  'packages/elements/generated/custom-elements.json',
  'packages/elements/generated/docs.d.ts',
  'packages/elements/generated/docs.json',
  'packages/elements/src/locales/en.ts',
  `${publicApiDirectory}/index.json`,
  ...wrapperTags.map((tag) => `${publicApiDirectory}/components/${tag}.json`),
  'packages/elements/llms.txt',
  ...wrapperTags.map((tag) => `packages/elements/llms/${tag}.md`),
  'packages/elements/llms/agent-setup.md',
  'packages/elements/llms/boolean-attributes.md',
  'packages/elements/llms/register-a-catalog-subset.md',
  'packages/elements/llms/server-rendered-pages.md',
  'packages/elements/llms/theming.md',
  'packages/elements/src/components.d.ts',
]);

const wrapperShells = Object.freeze([
  'packages/angular/src/index.ts',
  'packages/react/src/index.ts',
  'packages/react/src/runtime.ts',
  'packages/react/src/next-client.ts',
  'packages/react/src/next-server.ts',
  'packages/react/src/slot-url-policy.ts',
  'packages/vue/src/dialog-container.ts',
]);

const wrappers = Object.freeze([
  ...wrapperTags.map((tag) => `packages/react/src/${tag}.ts`),
  'packages/react/src/components.ts',
  'packages/react/src/next.ts',
  ...wrapperTags.map((tag) => `packages/vue/src/${tag}.ts`),
  'packages/vue/src/index.ts',
  'packages/angular/src/directives/angular-component-lib/boolean-attribute.ts',
  'packages/angular/src/directives/angular-component-lib/utils.ts',
  'packages/angular/src/directives/boolean-value-accessor.ts',
  'packages/angular/src/directives/index.ts',
  'packages/angular/src/directives/proxies.ts',
  'packages/angular/src/directives/select-value-accessor.ts',
  'packages/angular/src/directives/text-value-accessor.ts',
  'packages/angular/src/directives/value-accessor.ts',
  ...wrapperShells,
]);

const nativeTags = Object.keys(
  JSON.parse(
    readFileSync(
      new URL('../../packages/react-native/native-components.json', import.meta.url),
      'utf8',
    ),
  ),
).sort();

export const generatedGroups = Object.freeze({
  tokens: Object.freeze({
    required: tokens,
    handWritten: Object.freeze([]),
    scopes: Object.freeze([
      'packages/tokens/dist/css',
      'packages/tokens/generated',
      'packages/elements/docs/tokens-reference.mdx',
    ]),
  }),
  surfaces: Object.freeze({
    required: surfaces,
    handWritten: Object.freeze([]),
    scopes: Object.freeze([
      'AGENTS.md',
      'llms',
      siteFullSummary,
      'llms.txt',
      'packages/elements/generated',
      'packages/animation/generated',
      'packages/animation/loader',
      'packages/animation/src/components.d.ts',
      'packages/animation/src/scene-loaders.ts',
      ...sceneTags.map((tag) => `packages/animation/src/components/${tag}/${tag}.tsx`),
      ...animationPackageSnapshots,
      'packages/elements/llms',
      'packages/elements/llms.txt',
      'packages/elements/src/components.d.ts',
      'packages/elements/src/locales/en.ts',
    ]),
  }),
  catalog: Object.freeze({
    required: catalog,
    handWritten: Object.freeze([]),
    scopes: Object.freeze([
      'packages/catalog/src/generated',
      'packages/adapter-a2ui/generated',
      'packages/emitter/src/generated',
    ]),
  }),
  native: Object.freeze({
    required: Object.freeze([
      ...nativeTags.map((tag) => `packages/react-native/src/generated/${tag}.ts`),
      'packages/react-native/src/generated/shared-paths.json',
      'packages/react-native/src/generated/genui-map.ts',
      'packages/react-native/src/generated/genui-all.ts',
      'packages/react-native/src/generated/genui-inventory.ts',
      'packages/react-native/src/generated/contrast-endpoints.ts',
      'packages/react-native/src/generated/consumer-theme-schema.json',
      'packages/react-native/src/generated/theme-types.ts',
      ...nativeThemeEntries(nativeTags).map(
        (entry) => `packages/react-native/src/generated/tokens/${entry}.ts`,
      ),
      'changes/api/packages/react-native.json',
    ]),
    handWritten: Object.freeze([]),
    scopes: Object.freeze([
      'packages/react-native/src/generated',
      'changes/api/packages/react-native.json',
    ]),
  }),
  wrappers: Object.freeze({
    required: wrappers,
    handWritten: wrapperShells,
    scopes: Object.freeze(['packages/react/src', 'packages/vue/src', 'packages/angular/src']),
  }),
});

/**
 * Every tracked file the generation pipeline writes: each group's required
 * outputs minus its hand-written entries. Anything that must treat generated
 * code differently (the mutation scope) derives from this list rather than a
 * copy, so an output declared here is covered the day it is declared.
 */
export const generatedOutputs = Object.freeze(
  Object.values(generatedGroups).flatMap(({ required, handWritten }) =>
    required.filter((path) => !handWritten.includes(path)),
  ),
);

function git(root, args, { allowFailure = false } = {}) {
  const result = spawnSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error || (!allowFailure && result.status !== 0)) {
    throw new Error(
      result.stderr.trim() || result.error?.message || `git ${args.join(' ')} failed`,
    );
  }
  return result;
}

const lines = (source) => source.split(/\r?\n/u).filter(Boolean);

function validateNativeThemeExports(source, manifest) {
  const { exports } = JSON.parse(source);
  const expected = nativeThemeExports(nativeTags);
  for (const [entry, targets] of Object.entries(expected)) {
    const actual = exports[entry];
    if (actual === undefined)
      throw new Error(`generated sync native: missing theme export ${entry} in ${manifest}`);
    if (JSON.stringify(Object.entries(actual ?? {})) !== JSON.stringify(Object.entries(targets))) {
      throw new Error(`generated sync native: invalid theme export ${entry} in ${manifest}`);
    }
  }
  for (const entry of Object.keys(exports)) {
    if (entry.startsWith('./theme/') && !Object.hasOwn(expected, entry)) {
      throw new Error(`generated sync native: orphan theme export ${entry} in ${manifest}`);
    }
  }
}

export function validateGeneratedSync({ root, group, executeGit = git }) {
  const contract = generatedGroups[group];
  if (contract === undefined) {
    throw new Error(
      `generated sync group must be tokens, surfaces, catalog, native or wrappers; received ${String(group)}`,
    );
  }
  if (group === 'native') {
    const manifest = 'packages/react-native/package.json';
    // The build can rewrite the working manifest before this gate runs.
    const indexed = executeGit(root, ['show', `:${manifest}`]).stdout;
    validateNativeThemeExports(indexed, 'the indexed manifest');
    const working = readFileSync(resolve(root, manifest), 'utf8');
    if (working !== indexed) validateNativeThemeExports(working, 'the working manifest');
  }
  const required = new Set(contract.required);
  for (const path of contract.required) {
    const result = executeGit(root, ['ls-files', '--error-unmatch', '--', path], {
      allowFailure: true,
    });
    if (result.status !== 0) {
      throw new Error(`generated sync ${group}: ${path} must be tracked`);
    }
  }
  const tracked = lines(executeGit(root, ['ls-files', '--', ...contract.scopes]).stdout);
  const undeclaredTracked = tracked.filter((path) => !required.has(path));
  if (undeclaredTracked.length > 0) {
    throw new Error(
      `generated sync ${group}: undeclared tracked outputs: ${undeclaredTracked.join(', ')}`,
    );
  }
  const untracked = lines(
    executeGit(root, ['ls-files', '--others', '--exclude-standard', '--', ...contract.scopes])
      .stdout,
  );
  if (untracked.length > 0) {
    throw new Error(`generated sync ${group}: untracked outputs: ${untracked.join(', ')}`);
  }
  const diff = executeGit(root, ['diff', '--exit-code', '--', ...contract.required], {
    allowFailure: true,
  });
  if (diff.status !== 0) {
    throw new Error(`generated sync ${group}: generated output drift detected`);
  }
  return { group, files: contract.required.length };
}

export function runGeneratedSyncCli({
  arguments_ = process.argv.slice(2),
  root = process.cwd(),
  stdout = process.stdout,
  executeGit = git,
} = {}) {
  if (arguments_.length !== 1) {
    throw new Error('usage: check-generated-sync.mjs <tokens|surfaces|catalog|native|wrappers>');
  }
  const result = validateGeneratedSync({ root, group: arguments_[0], executeGit });
  stdout.write(`PASS generated-sync ${result.group}: ${String(result.files)} tracked files\n`);
  return result;
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : null;
if (invokedPath === import.meta.url) {
  try {
    runGeneratedSyncCli();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
