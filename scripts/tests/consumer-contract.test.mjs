// @spec:018-project-integrity-hardening#S8
// @spec:167-loader-on-component-modules
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFile,
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  browserSnippetContract,
  createBrowserModuleGraph,
  executeConsumerContract,
  executableBrowserSnippets,
  extractExecutableSnippets,
  extractInstallExamples,
  moduleSpecifiers,
  readPackedLlmsFromTarball,
} from '../consumer-contract.mjs';
import {
  bundleLoaderApplications,
  LOADER_PROBE_APPLICATION,
  loaderBundleEvidence,
  workspaceBundlers,
} from '../consumer-loader-bundles.mjs';
import { workspaceCorepackHome } from '../release/consumer-install.mjs';
import {
  createConsumerFixture,
  diagnostic,
  packConsumerCandidate,
  packageJson,
  runConsumerContract,
  writeFixtureFile,
} from './fixtures/consumer-contract.mjs';

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const hiddenImport = '@kimen/elements/dist/private.js';

// These CLI tests exercise inputs and validation without starting a loader browser.
const runQuickstart = (fixture, environment) =>
  runConsumerContract(fixture, environment, 'quickstart');

test('S8 the isolated fixture can reuse the workspace Corepack shim with egress disabled', async (t) => {
  const fixture = await createConsumerFixture(t, { includeRegistration: false });
  const cache = join(fixture.root, 'workspace-corepack');
  await writeFixtureFile(cache, 'prepared', '');
  const pinnedPnpm = spawnSync('sh', ['-c', 'command -v pnpm'], { encoding: 'utf8' }).stdout.trim();
  assert.ok(pinnedPnpm);
  await writeFixtureFile(fixture.root, 'bin/workspace-pnpm-path', `${pinnedPnpm}\n`);
  await writeFixtureFile(
    fixture.root,
    'bin/pnpm',
    `#!/bin/sh
test "$COREPACK_ENABLE_NETWORK" = 0 && test -f "$COREPACK_HOME/prepared" || {
  echo 'fixture Corepack shim needs its prepared pnpm' >&2
  exit 91
}
IFS= read -r workspace_pnpm <"$(dirname "$0")/workspace-pnpm-path"
exec "$workspace_pnpm" "$@"
`,
  );
  await chmod(join(fixture.root, 'bin/pnpm'), 0o755);
  const previous = process.env.COREPACK_HOME;
  process.env.COREPACK_HOME = cache;
  t.after(() => {
    if (previous === undefined) delete process.env.COREPACK_HOME;
    else process.env.COREPACK_HOME = previous;
  });
  const result = runQuickstart(fixture, {
    PATH: `${join(fixture.root, 'bin')}:${process.env.PATH}`,
  });
  assert.equal(result.status, 1);
  assert.match(diagnostic(result), /registration call/u);
});

test('S8 the standalone real smoke keeps the prepared Corepack cache in the offline recipe', async (t) => {
  const fixture = await createConsumerFixture(t, {
    includeAnchorButton: true,
    includeRegistration: false,
  });
  const bin = join(fixture.root, 'bin');
  const prepared = join(fixture.root, 'prepared-corepack');
  const browsers = join(fixture.root, 'empty-browsers');
  await Promise.all([mkdir(bin), mkdir(prepared), mkdir(browsers)]);
  await writeFile(join(prepared, 'ready'), '');
  await writeFile(join(bin, 'workspace-corepack'), `${workspaceCorepackHome()}\n`);
  await writeFile(join(bin, 'pinned-workspace'), `${await realpath(repositoryRoot)}\n`);
  for (const tool of ['npm', 'pnpm']) {
    const path = spawnSync('sh', ['-c', `command -v ${tool}`], { encoding: 'utf8' });
    assert.equal(path.status, 0, path.stderr);
    await symlink(path.stdout.trim(), join(bin, `real-${tool}`));
  }
  await Promise.all([
    copyFile(fixture.elementsTarball, join(bin, 'elements.tgz')),
    copyFile(fixture.tokensTarball, join(bin, 'tokens.tgz')),
    writeFile(
      join(bin, 'npm'),
      `#!/bin/sh
if [ "$1" != pack ]; then exec "\${0%/*}/real-npm" "$@"; fi
package="\${2##*/}"
for destination do :; done
cp "\${0%/*}/$package.tgz" "$destination/$package.tgz" || exit
printf '[{"filename":"%s.tgz"}]\\n' "$package"
`,
      { mode: 0o755 },
    ),
    writeFile(
      join(bin, 'pnpm'),
      `#!/bin/sh
if [ "$COREPACK_ENABLE_NETWORK" != 0 ] || [ ! -f "$COREPACK_HOME/ready" ]; then
  echo 'the smoke did not preserve the prepared Corepack cache' >&2
  exit 91
fi
IFS= read -r workspace <"\${0%/*}/pinned-workspace"
if [ "$(pwd -P)" != "$workspace" ] || [ "$2" != --dir ]; then
  echo 'Corepack has no project pin outside the workspace without a default manager' >&2
  exit 92
fi
touch "\${0%/*}/prepared-pnpm-used"
IFS= read -r COREPACK_HOME <"\${0%/*}/workspace-corepack"
export COREPACK_HOME
exec "\${0%/*}/real-pnpm" "$@"
`,
      { mode: 0o755 },
    ),
  ]);
  const result = spawnSync(
    process.execPath,
    [join(repositoryRoot, 'scripts/tests/consumer-contract-real-smoke.mjs')],
    {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        COREPACK_HOME: prepared,
        KIMEN_CACHE_ENV_READY: '1',
        PATH: `${bin}:${process.env.PATH}`,
        PLAYWRIGHT_BROWSERS_PATH: browsers,
      },
    },
  );
  assert.equal(result.status, 1);
  assert.match(diagnostic(result), /registration call/u);
  await readFile(join(bin, 'prepared-pnpm-used'));
});

test('S8 the PR packed consumer reports both quickstart and loader failures', async (t) => {
  const fixture = await createConsumerFixture(t, { includeRegistration: false });
  const { verify, ...options } = await packConsumerCandidate(fixture);
  const { runPackedConsumer } = await import('../release/packed-consumer.mjs');
  const runContract = (inputs) =>
    executeConsumerContract(inputs, {
      bundleLoaderApplications,
      runLoaderBundleSmoke: async ({ bundles }) => {
        assert.deepEqual(
          bundles.map(({ bundler }) => bundler),
          ['esbuild', 'vite'],
        );
        throw new Error('injected loader failure');
      },
    });

  await assert.rejects(
    runPackedConsumer(options, { verify, runContract }),
    /registration call[\s\S]*injected loader failure/u,
  );
  await assert.rejects(
    runPackedConsumer({ ...options, check: 'quickstart' }, { verify, runContract }),
    (error) =>
      /registration call/u.test(error.message) && !/injected loader failure/u.test(error.message),
  );
  await assert.rejects(
    runPackedConsumer({ ...options, check: 'loader' }, { verify, runContract }),
    (error) =>
      /injected loader failure/u.test(error.message) && !/registration call/u.test(error.message),
  );
});

test('S8 a missing shipped install recipe does not block the fixed packed loader install', async (t) => {
  const fixture = await createConsumerFixture(t, { installCommands: [] });
  const { verify, ...options } = await packConsumerCandidate(fixture);
  const { runPackedConsumer } = await import('../release/packed-consumer.mjs');
  const runContract = (inputs) =>
    executeConsumerContract(inputs, {
      bundleLoaderApplications: async (input) => {
        const { dependencies } = JSON.parse(
          await readFile(join(input.consumerDirectory, 'package.json'), 'utf8'),
        );
        assert.deepEqual(Object.keys(dependencies), ['@kimen/elements']);
        return bundleLoaderApplications(input);
      },
      runLoaderBundleSmoke: async ({ bundles }) => {
        const failures = bundles.map(({ bundler }) => `${bundler}: injected loader failure`);
        throw new Error(failures.join('\n'));
      },
    });

  await assert.rejects(
    runPackedConsumer(options, { verify, runContract }),
    /no observed installation example[\s\S]*esbuild: injected loader failure[\s\S]*vite: injected loader failure/u,
  );
  await assert.rejects(
    runPackedConsumer({ ...options, check: 'quickstart' }, { verify, runContract }),
    (error) =>
      /no observed installation example/u.test(error.message) &&
      !/injected loader failure/u.test(error.message),
  );
  await assert.rejects(
    runPackedConsumer({ ...options, check: 'loader' }, { verify, runContract }),
    (error) =>
      /esbuild: injected loader failure[\s\S]*vite: injected loader failure/u.test(error.message) &&
      !/no observed installation example/u.test(error.message),
  );
});

test('S8 a failed esbuild build still runs the browser probe on the successful Vite bundle', async (t) => {
  const fixture = await createConsumerFixture(t);
  await assert.rejects(
    executeConsumerContract(
      {
        'elements-tarball': fixture.elementsTarball,
        'tokens-tarball': fixture.tokensTarball,
        'consumer-dir': fixture.consumer,
        'cache-dir': join(fixture.root, 'cache'),
        report: fixture.report,
      },
      {
        runBrowserSmoke: async () => ({}),
        bundleLoaderApplications: (input) =>
          bundleLoaderApplications(input, {
            bundlers: {
              ...workspaceBundlers(),
              esbuild: () => {
                throw new Error('injected esbuild failure');
              },
            },
          }),
        runLoaderBundleSmoke: async ({ bundles }) => {
          assert.deepEqual(
            bundles.map(({ bundler }) => bundler),
            ['vite'],
          );
          throw new Error('injected Vite browser failure');
        },
      },
    ),
    /injected esbuild failure[\s\S]*esbuild browser probe: not run \(blocked by esbuild build\)[\s\S]*injected Vite browser failure/u,
  );
});

test('S8 an invalid Elements quickstart still reports a separate packed Animation failure', async (t) => {
  const fixture = await createConsumerFixture(t, { includeRegistration: false });
  await assert.rejects(
    executeConsumerContract({
      check: 'quickstart',
      'elements-tarball': fixture.elementsTarball,
      'tokens-tarball': fixture.tokensTarball,
      'animation-tarball': join(fixture.root, 'missing-animation.tgz'),
      llms: fixture.llms,
      'consumer-dir': fixture.consumer,
      'cache-dir': join(fixture.root, 'cache'),
      report: fixture.report,
    }),
    /registration call[\s\S]*Packed Animation:.*missing-animation\.tgz/iu,
  );
});

test('S3 esbuild and Vite identify the implementation in a symlinked workspace package', async (t) => {
  const consumerDirectory = await mkdtemp(join(tmpdir(), 'kimen-linked-loader-'));
  t.after(() => rm(consumerDirectory, { force: true, recursive: true }));
  const scope = join(consumerDirectory, 'node_modules/@kimen');
  await mkdir(scope, { recursive: true });
  await symlink(join(repositoryRoot, 'packages/elements'), join(scope, 'elements'));
  const foreign = 'fixture/@kimen/elements/dist/ki-dialog.js';
  await writeFixtureFile(consumerDirectory, foreign, 'globalThis.fixtureStarted = true;');
  for (const bundle of await bundleLoaderApplications({
    consumerDirectory,
    source: `import "../${foreign}";\n${LOADER_PROBE_APPLICATION}`,
  })) {
    const requested = [...bundle.outputs]
      .filter(([, chunk]) => chunk.entry || chunk.buttonModules.length > 0)
      .map(([file]) => file);
    assert.equal(
      loaderBundleEvidence({
        ...bundle,
        engine: 'chromium',
        requested,
        startupRequested: [],
        blocked: [],
        errors: [],
        observation: { hydrated: true, shadowButtonRendered: true, startupPageEmpty: true },
      }).componentChunkLoaded,
      true,
      bundle.bundler,
    );
  }
});

test('S3 both bundlers reject an implementation dynamically fetched before the button is mounted', async (t) => {
  const fixture = await createConsumerFixture(t, { preloadButton: 'dynamic' });
  const { verify, ...options } = await packConsumerCandidate(fixture);
  const { runPackedConsumer } = await import('../release/packed-consumer.mjs');
  await assert.rejects(
    runPackedConsumer(options, {
      verify,
      runContract: (inputs) =>
        executeConsumerContract(inputs, {
          runBrowserSmoke: async () => ({}),
          async runLoaderBundleSmoke({ bundles, engine }) {
            for (const bundle of bundles) {
              const implementation = [...bundle.outputs]
                .filter(([, chunk]) => chunk.buttonModules.includes('ki-button2'))
                .map(([file]) => file);
              assert.ok(implementation.length > 0, bundle.bundler);
              assert.throws(
                () =>
                  loaderBundleEvidence({
                    ...bundle,
                    engine,
                    startupRequested: implementation,
                    requested: [...bundle.outputs.keys()],
                    blocked: [],
                    errors: [],
                    observation: {
                      hydrated: true,
                      shadowButtonRendered: true,
                      startupPageEmpty: true,
                    },
                  }),
                /"startupImplementation":\["[^"]+\.js"\]/u,
                bundle.bundler,
              );
            }
            throw new Error('dynamic startup import rejected by both bundlers');
          },
        }),
    }),
    /dynamic startup import rejected by both bundlers/u,
  );
});

test('@spec:018-project-integrity-hardening S8 parses minified, re-exported, and dynamic ESM specifiers', () => {
  assert.deepEqual(
    moduleSpecifiers(
      'import{x}from"@scope/minified";export{y}from"./re-export.js";import("dynamic-package");',
    ),
    ['@scope/minified', './re-export.js', 'dynamic-package'],
  );
});

test('@spec:018-project-integrity-hardening S8 derives executable browser code from the documented registration snippet', () => {
  const snippets = [
    [
      "import { defineCustomElement as defineKiButton } from '@kimen/elements/ki-button';",
      "import '@kimen/tokens/css';",
      'defineKiButton();',
    ].join('\n'),
    "const button: HTMLElement = document.createElement('ki-button');\ndocument.body.append(button);",
  ];

  const contract = browserSnippetContract(snippets);
  const source = executableBrowserSnippets(snippets, contract.tokenCssSpecifiers);

  assert.deepEqual(contract, {
    elementSpecifier: '@kimen/elements/ki-button',
    tokenCssSpecifiers: ['@kimen/tokens/css'],
  });
  assert.match(source, /defineKiButton\(\)/u);
  assert.match(source, /document\.createElement\('ki-button'\)/u);
  assert.doesNotMatch(source, /@kimen\/tokens\/css/u);
  assert.doesNotMatch(source, /: HTMLElement/u);
});

test('@spec:018-project-integrity-hardening S8 rejects unsupported JS or TS fences instead of silently skipping them', () => {
  assert.throws(
    () =>
      extractExecutableSnippets(
        '```js\naccepted();\n```\n```tsx\nconst skipped = <button />;\n```\n',
      ),
    /unsupported executable fence.*tsx/iu,
  );
});

test('@spec:018-project-integrity-hardening S8 rejects unterminated or alternate Markdown fences instead of omitting executable code', () => {
  const validSnippet = '```js\naccepted();\n```\n';

  assert.throws(
    () => extractExecutableSnippets(`${validSnippet}\n\`\`\`ts\nunclosed();\n`),
    /unterminated|unclosed|fence/iu,
  );
  assert.throws(
    () => extractExecutableSnippets(`${validSnippet}\n~~~tsx\nskipped();\n~~~\n`),
    /unsupported.*fence|fence.*unsupported/iu,
  );
  assert.throws(
    () => extractExecutableSnippets(`${validSnippet}\n\`\`\`\`ts\nskipped();\n\`\`\`\`\n`),
    /unsupported.*fence|fence.*unsupported/iu,
  );
});

test('@spec:018-project-integrity-hardening S8 rejects an install command hidden in an unsupported fence', () => {
  assert.throws(
    () =>
      extractInstallExamples(
        'Install with `pnpm add @kimen/elements @kimen/tokens`.\n```powershell\nnpm install @kimen/elements @kimen/tokens\n```\n',
      ),
    /unsupported installation fence.*powershell/iu,
  );
});

test('@spec:018-project-integrity-hardening S8 rejects installation guidance in unterminated or alternate fences', () => {
  const validInstall = 'Install with `pnpm add @kimen/elements @kimen/tokens`.\n';

  assert.throws(
    () =>
      extractInstallExamples(
        `${validInstall}\n~~~shell\nnpm install @kimen/elements @kimen/tokens\n~~~\n`,
      ),
    /fence/iu,
  );
  assert.throws(
    () =>
      extractInstallExamples(
        `${validInstall}\n\`\`\`shell\nnpm install @kimen/elements @kimen/tokens\n`,
      ),
    /unterminated|fence/iu,
  );
});

test('@spec:018-project-integrity-hardening S8 delays each browser completion marker until an async error checkpoint', () => {
  const source = executableBrowserSnippets(
    ["Promise.reject(new Error('late snippet failure'));"],
    ['@kimen/tokens/css'],
  );
  const checkpoint = source.indexOf('requestAnimationFrame');
  const completionMarker = source.indexOf('dataset');

  assert.ok(checkpoint >= 0, source);
  assert.ok(completionMarker > checkpoint, source);
});

test('@spec:018-project-integrity-hardening S8 rejects imported registration that is never executed', () => {
  assert.throws(
    () =>
      browserSnippetContract([
        "import { defineCustomElement } from '@kimen/elements/ki-button';\nimport '@kimen/tokens/css';",
      ]),
    /registration call/iu,
  );
});

test('@spec:018-project-integrity-hardening S8 reports every documented token stylesheet in document order and keeps none in the executable code', () => {
  const snippets = [
    [
      "import { defineCustomElement as defineKiButton } from '@kimen/elements/ki-button';",
      "import '@kimen/tokens/css';",
      "import '@kimen/tokens/css/base';",
      'defineKiButton();',
    ].join('\n'),
  ];

  const contract = browserSnippetContract(snippets);
  const source = executableBrowserSnippets(snippets, contract.tokenCssSpecifiers);

  assert.deepEqual(contract.tokenCssSpecifiers, ['@kimen/tokens/css', '@kimen/tokens/css/base']);
  assert.match(source, /defineKiButton\(\)/u);
  assert.doesNotMatch(source, /@kimen\/tokens/u);
});

test('@spec:018-project-integrity-hardening S8 rejects guidance that documents no token stylesheet', () => {
  assert.throws(
    () =>
      browserSnippetContract([
        "import { defineCustomElement } from '@kimen/elements/ki-button';\ndefineCustomElement();",
      ]),
    /stylesheet/iu,
  );
});

// The packed guidance is generated, and the contract that executes it lives
// in another file: nothing but this test ties the two together on an ordinary
// change. The real consumer smoke only runs at release.
test('@spec:018-project-integrity-hardening S8 the committed llms.txt quick start is one the consumer contract can execute', async () => {
  const guidance = await readFile(join(repositoryRoot, 'packages/elements/llms.txt'), 'utf8');
  const snippets = extractExecutableSnippets(guidance).map(({ source }) => source);

  const contract = browserSnippetContract(snippets);
  const source = executableBrowserSnippets(snippets, contract.tokenCssSpecifiers);

  assert.equal(contract.elementSpecifier, '@kimen/elements/ki-button');
  // The documented default theme: the core and the button's own sheet (spec 166).
  for (const specifier of ['@kimen/tokens/css/core', '@kimen/tokens/css/ki-button']) {
    assert.ok(
      contract.tokenCssSpecifiers.includes(specifier),
      `${specifier} is not among ${JSON.stringify(contract.tokenCssSpecifiers)}`,
    );
  }
  assert.doesNotMatch(source, /@kimen\/tokens/u);
});

test('@spec:018-project-integrity-hardening S8 maps a minified bare dependency before browser launch', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-browser-module-graph-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const packageRoot = join(root, 'node_modules/@kimen/elements');
  const metadata = {
    name: '@kimen/elements',
    exports: {
      './ki-button': './dist/ki-button.js',
      './runtime': './dist/runtime.js',
    },
  };
  await Promise.all([
    writeFixtureFile(packageRoot, 'package.json', packageJson(metadata)),
    writeFixtureFile(
      packageRoot,
      'dist/ki-button.js',
      "import{x}from'@kimen/elements/runtime';export const defineCustomElement=x;\n",
    ),
    writeFixtureFile(packageRoot, 'dist/runtime.js', 'export const x = () => {};\n'),
  ]);

  const graph = await createBrowserModuleGraph({
    consumerDirectory: root,
    elementSpecifier: '@kimen/elements/ki-button',
    elementTarget: './dist/ki-button.js',
    elements: { metadata, packageRoot },
  });

  assert.deepEqual(Object.keys(graph.importMap).sort(), [
    '@kimen/elements/ki-button',
    '@kimen/elements/runtime',
  ]);
  assert.equal(graph.roots.length, 1);
});

test('@spec:018-project-integrity-hardening S8 resolves an unhoisted pnpm dependency from the importing package virtual root', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-browser-pnpm-graph-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const consumer = join(root, 'consumer');
  const virtualStore = join(consumer, 'node_modules/.pnpm');
  const elementsRoot = join(virtualStore, '@kimen+elements@1.0.0/node_modules/@kimen/elements');
  const stencilRoot = join(virtualStore, '@stencil+core@4.43.5/node_modules/@stencil/core');
  const elementsLink = join(consumer, 'node_modules/@kimen/elements');
  const stencilLink = join(virtualStore, '@kimen+elements@1.0.0/node_modules/@stencil/core');
  const elementsMetadata = {
    name: '@kimen/elements',
    version: '1.0.0',
    exports: { './ki-button': './dist/ki-button.js' },
  };

  await Promise.all([
    writeFixtureFile(elementsRoot, 'package.json', packageJson(elementsMetadata)),
    writeFixtureFile(
      elementsRoot,
      'dist/ki-button.js',
      "import '@stencil/core/internal/client';\nexport const defineCustomElement = () => {};\n",
    ),
    writeFixtureFile(
      stencilRoot,
      'package.json',
      packageJson({
        name: '@stencil/core',
        version: '4.43.5',
        exports: { './internal/client': './internal/client/index.js' },
      }),
    ),
    writeFixtureFile(stencilRoot, 'internal/client/index.js', 'export const BUILD = {};\n'),
  ]);
  await Promise.all([
    mkdir(dirname(elementsLink), { recursive: true }),
    mkdir(dirname(stencilLink), { recursive: true }),
  ]);
  await Promise.all([
    symlink(elementsRoot, elementsLink, 'dir'),
    symlink(stencilRoot, stencilLink, 'dir'),
  ]);

  const graph = await createBrowserModuleGraph({
    consumerDirectory: consumer,
    elementSpecifier: '@kimen/elements/ki-button',
    elementTarget: './dist/ki-button.js',
    elements: { metadata: elementsMetadata, packageRoot: elementsRoot },
  });

  assert.deepEqual(Object.keys(graph.importMap).sort(), [
    '@kimen/elements/ki-button',
    '@stencil/core/internal/client',
  ]);
  assert.equal(graph.roots.length, 2);
  const stencilPhysicalRoot = await realpath(stencilRoot);
  assert.equal(
    graph.roots.some(({ root: packageRoot }) => packageRoot === stencilPhysicalRoot),
    true,
  );
});

test('@spec:018-project-integrity-hardening S8 rejects one bare package name resolving to ambiguous pnpm roots or versions', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-browser-pnpm-ambiguous-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const consumer = join(root, 'consumer');
  const modules = join(consumer, 'node_modules');
  const virtualStore = join(modules, '.pnpm');
  const elementsRoot = join(virtualStore, '@kimen+elements@1.0.0/node_modules/@kimen/elements');
  const packageARoot = join(virtualStore, 'package-a@1.0.0/node_modules/package-a');
  const packageBRoot = join(virtualStore, 'package-b@1.0.0/node_modules/package-b');
  const sharedV1Root = join(virtualStore, 'shared@1.0.0/node_modules/shared');
  const sharedV2Root = join(virtualStore, 'shared@2.0.0/node_modules/shared');
  const elementsMetadata = {
    name: '@kimen/elements',
    version: '1.0.0',
    exports: { './ki-button': './dist/ki-button.js' },
  };

  await Promise.all([
    writeFixtureFile(elementsRoot, 'package.json', packageJson(elementsMetadata)),
    writeFixtureFile(
      elementsRoot,
      'dist/ki-button.js',
      "import 'package-a';\nimport 'package-b';\nexport const defineCustomElement = () => {};\n",
    ),
    writeFixtureFile(
      packageARoot,
      'package.json',
      packageJson({ name: 'package-a', version: '1.0.0', exports: './index.js' }),
    ),
    writeFixtureFile(packageARoot, 'index.js', "import 'shared/value';\n"),
    writeFixtureFile(
      packageBRoot,
      'package.json',
      packageJson({ name: 'package-b', version: '1.0.0', exports: './index.js' }),
    ),
    writeFixtureFile(packageBRoot, 'index.js', "import 'shared/value';\n"),
    writeFixtureFile(
      sharedV1Root,
      'package.json',
      packageJson({
        name: 'shared',
        version: '1.0.0',
        exports: { './value': './value.js' },
      }),
    ),
    writeFixtureFile(sharedV1Root, 'value.js', 'export const value = 1;\n'),
    writeFixtureFile(
      sharedV2Root,
      'package.json',
      packageJson({
        name: 'shared',
        version: '2.0.0',
        exports: { './value': './value.js' },
      }),
    ),
    writeFixtureFile(sharedV2Root, 'value.js', 'export const value = 2;\n'),
  ]);

  const links = [
    [join(modules, '@kimen/elements'), elementsRoot],
    [join(modules, 'package-a'), packageARoot],
    [join(modules, 'package-b'), packageBRoot],
    [join(modules, 'shared'), sharedV1Root],
    [join(virtualStore, 'package-a@1.0.0/node_modules/shared'), sharedV1Root],
    [join(virtualStore, 'package-b@1.0.0/node_modules/shared'), sharedV2Root],
  ];
  await Promise.all(links.map(([link]) => mkdir(dirname(link), { recursive: true })));
  await Promise.all(links.map(([link, target]) => symlink(target, link, 'dir')));

  await assert.rejects(
    createBrowserModuleGraph({
      consumerDirectory: consumer,
      elementSpecifier: '@kimen/elements/ki-button',
      elementTarget: './dist/ki-button.js',
      elements: { metadata: elementsMetadata, packageRoot: elementsRoot },
    }),
    /ambiguous.*shared.*1\.0\.0.*2\.0\.0|shared.*(?:root|version).*ambiguous/iu,
  );
});

test('@spec:018-project-integrity-hardening S8 rejects incomplete alternative install commands', async (t) => {
  const fixture = await createConsumerFixture(t, {
    importPath: hiddenImport,
    installCommands: ['npm install @kimen/elements', 'pnpm add @kimen/tokens'],
  });
  const result = runQuickstart(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /npm install @kimen\/elements: .*absent for @kimen\/tokens/iu);
  assert.match(diagnostic(result), /pnpm add @kimen\/tokens: .*absent for @kimen\/elements/iu);
  const lock = JSON.parse(await readFile(join(fixture.consumer, 'package-lock.json'), 'utf8'));
  assert.deepEqual(Object.keys(lock.packages[''].dependencies), ['@kimen/elements']);
  await assert.rejects(readFile(fixture.report, 'utf8'), { code: 'ENOENT' });
});

test('@spec:018-project-integrity-hardening S8 compiles and renders from each documented offline installation', async (t) => {
  const installCommands = [
    'pnpm add @kimen/elements @kimen/tokens',
    'npm i @kimen/tokens @kimen/elements',
  ];
  const fixture = await createConsumerFixture(t, {
    tokenDependencies: { '@csstools/css-tokenizer': '4.0.3' },
    installCommands,
  });
  const installations = [];
  const report = await executeConsumerContract(
    {
      'elements-tarball': fixture.elementsTarball,
      'tokens-tarball': fixture.tokensTarball,
      'consumer-dir': fixture.consumer,
      'cache-dir': dirname(fixture.npmCache),
      llms: fixture.llms,
      report: fixture.report,
    },
    {
      runBrowserSmoke: async ({ consumerDirectory, installedPackages }) => {
        await readFile(join(consumerDirectory, 'llms-snippet-1.ts'));
        const files = await readdir(consumerDirectory);
        const locks = files.filter((file) =>
          ['pnpm-lock.yaml', 'package-lock.json'].includes(file),
        );
        assert.equal(locks.length, 1, files.join(', '));
        const lock = await readFile(join(consumerDirectory, locks[0]), 'utf8');
        assert.equal(installedPackages.size, 2);
        installations.push({ consumerDirectory, lockName: locks[0], lock });
        return {};
      },
      bundleLoaderApplications: async () => [],
      runLoaderBundleSmoke: async () => [],
    },
  );
  assert.deepEqual(
    installations.map(({ lockName }) => lockName),
    ['pnpm-lock.yaml', 'package-lock.json'],
  );
  assert.notEqual(installations[0].consumerDirectory, installations[1].consumerDirectory);
  assert.match(installations[0].lock, /tarball: file:.*csstools-css-tokenizer-4\.0\.3\.tgz/u);
  assert.match(
    JSON.parse(installations[1].lock).packages['node_modules/@csstools/css-tokenizer'].resolved,
    /^file:.*csstools-css-tokenizer-4\.0\.3\.tgz$/u,
  );
  assert.deepEqual(
    report.installationRuns,
    installCommands.map((command) => ({
      command,
      manager: command.split(' ')[0],
      status: 'passed',
    })),
  );
});

test('@spec:018-project-integrity-hardening S8 rejects a physically packed llms import that is absent from package exports', async (t) => {
  const fixture = await createConsumerFixture(t, { importPath: hiddenImport });

  const result = runQuickstart(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /not exported|non-exported|package exports/i);
  assert.match(diagnostic(result), new RegExp(hiddenImport.replaceAll('.', '\\.')));
});

test('S8 installs distinct candidate tarballs with identical input basenames', async (t) => {
  const fixture = await createConsumerFixture(t, {
    importPath: hiddenImport,
    installCommands: ['npm install @kimen/elements @kimen/tokens'],
  });
  for (const key of ['elementsTarball', 'tokensTarball']) {
    const path = join(fixture.root, key, 'package.tgz');
    await mkdir(dirname(path));
    await copyFile(fixture[key], path);
    fixture[key] = path;
  }
  const result = runQuickstart(fixture);
  assert.notEqual(result.status, 0);
  // The missing export is checked only after both tarballs were installed.
  assert.match(diagnostic(result), /non-exported|not exported/iu);
  for (const name of ['@kimen/elements', '@kimen/tokens']) {
    const installed = JSON.parse(
      await readFile(join(fixture.consumer, 'node_modules', name, 'package.json'), 'utf8'),
    );
    assert.equal(installed.name, name);
  }
});

test('@spec:018-project-integrity-hardening S8 rejects unknown browser engines before consuming the candidate', async (t) => {
  const fixture = await createConsumerFixture(t);

  const result = runQuickstart(fixture, { KIMEN_BROWSER_ENGINE: 'safari' });

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /KIMEN_BROWSER_ENGINE.*chromium.*firefox.*webkit.*safari/iu);
  await assert.rejects(readFile(fixture.report, 'utf8'));
});

test('@spec:018-project-integrity-hardening S8 rejects an llms file that is not the one shipped in the elements tarball', async (t) => {
  const fixture = await createConsumerFixture(t);
  await writeFile(fixture.llms, '# stale external guidance\n', 'utf8');

  const result = runQuickstart(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /llms.*(?:tarball|packed|bytes|mismatch)/iu);
});

test('@spec:018-project-integrity-hardening S8 rejects installation guidance for a package not backed by the tarballs', async (t) => {
  const fixture = await createConsumerFixture(t, {
    installPackages: ['@kimen/elements', '@kimen/wrong'],
  });

  const result = runQuickstart(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /installation.*@kimen\/wrong|@kimen\/wrong.*installation/iu);
});

test('@spec:018-project-integrity-hardening S8 rejects a pre-populated consumer directory', async (t) => {
  const fixture = await createConsumerFixture(t);
  await writeFile(join(fixture.consumer, 'stale-lock.json'), '{}\n', 'utf8');

  const result = runQuickstart(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /consumer directory.*(?:empty|clean)/iu);
});

test('@spec:018-project-integrity-hardening S8 rejects a clean-consumer path that is a symbolic link', async (t) => {
  const fixture = await createConsumerFixture(t);
  await rm(fixture.consumer, { force: true, recursive: true });
  await symlink(fixture.home, fixture.consumer, 'dir');

  const result = runQuickstart(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /consumer directory.*symbolic link/iu);
});

test('@spec:018-project-integrity-hardening S8 rejects guidance that imports registration but never calls it', async (t) => {
  const fixture = await createConsumerFixture(t, { includeRegistration: false });

  const result = runQuickstart(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /defineCustomElement|registration.*call/iu);
});

test('@spec:018-project-integrity-hardening S8 the PR candidate runner rejects a broken shipped quickstart before launching a browser', async (t) => {
  const generated = await readFile(join(repositoryRoot, 'packages/elements/llms.txt'), 'utf8');
  const broken = generated.replace(/^defineKiButton\(\);$/mu, '');
  assert.notEqual(broken, generated, 'the generated quickstart must contain the registration call');
  const fixture = await createConsumerFixture(t, { guidance: broken, pageContractStyles: '' });
  const { verify, ...options } = await packConsumerCandidate(fixture);
  const { runPackedConsumer } = await import('../release/packed-consumer.mjs');
  await assert.rejects(
    runPackedConsumer({ ...options, check: 'quickstart' }, { verify }),
    /must include a registration call to the imported defineCustomElement/u,
  );
});

test('S8 both release and PR reject Yarn in otherwise complete packed consumer evidence', async (t) => {
  const fixture = await createConsumerFixture(t);
  const { verify, ...options } = await packConsumerCandidate(fixture);
  const { runPackedConsumer } = await import('../release/packed-consumer.mjs');
  const evidence = (manager) => {
    const packages = ['@kimen/elements', '@kimen/tokens'];
    const command = `${manager} ${manager === 'npm' ? 'install' : 'add'} ${packages.join(' ')}`;
    return {
      schemaVersion: 1,
      installationExamples: [{ command, packages }],
      installationRuns: [{ command, manager, status: 'passed' }],
      loaderInstallation: {
        command: 'npm install @kimen/elements',
        manager: 'npm',
        status: 'passed',
      },
      packages: packages.map((name) => ({ name, source: 'tarball', workspaceLinked: false })),
      snippets: [{ index: 1, language: 'ts', status: 'passed' }],
      loader: ['esbuild', 'vite'].map((bundler) => ({
        bundler,
        engine: 'chromium',
        componentChunkLoaded: true,
        shadowButtonRendered: true,
        hydrated: true,
        startupPageEmpty: true,
        startupImplementationRequested: false,
        blockedRequests: [],
        pageErrors: [],
      })),
      browser: {
        engine: 'chromium',
        tagName: 'ki-button',
        customElementDefined: true,
        shadowButtonRendered: true,
        executedSnippetCount: 1,
        httpRequestPolicyEnforced: true,
        networkPolicyScope: ['http(s)-requests', 'websocket'],
        themeCustomPropertiesResolved: true,
        themeResolved: true,
        themeTokenOverrideResolved: true,
        webSocketPolicyEnforced: true,
      },
    };
  };
  assert.deepEqual(
    await runPackedConsumer(options, { verify, runContract: async () => evidence('npm') }),
    evidence('npm'),
  );
  const { loader: bothBundles, loaderInstallation, ...quickstart } = evidence('npm');
  const { schemaVersion, packages } = quickstart;
  const loaderReport = {
    schemaVersion,
    loaderInstallation,
    packages: packages.slice(0, 1),
    loader: bothBundles,
  };
  assert.deepEqual(
    await runPackedConsumer(
      { ...options, check: 'quickstart' },
      { verify, runContract: async () => quickstart },
    ),
    quickstart,
  );
  assert.deepEqual(
    await runPackedConsumer(
      { ...options, check: 'loader' },
      { verify, runContract: async () => loaderReport },
    ),
    loaderReport,
  );
  await assert.rejects(
    runPackedConsumer(
      { ...options, check: 'loader' },
      { verify, runContract: async () => ({ ...loaderReport, loader: [] }) },
    ),
    /incomplete packed loader evidence/u,
  );
  const [esbuild, vite] = evidence('npm').loader;
  for (const loader of [
    undefined,
    [esbuild],
    [esbuild, esbuild],
    [esbuild, { ...vite, startupPageEmpty: undefined }],
  ]) {
    await assert.rejects(
      runPackedConsumer(options, {
        verify,
        runContract: async () => ({ ...evidence('npm'), loader }),
      }),
      /packed loader evidence/u,
    );
  }
  await assert.rejects(
    runPackedConsumer(options, { verify, runContract: async () => evidence('yarn') }),
    /unsupported installation manager: yarn/u,
  );
  assert.throws(
    () => extractInstallExamples('`yarn add @kimen/elements @kimen/tokens`'),
    /unsupported installation command: yarn/u,
  );
});

test('S3 both bundlers detect an undisplayed dialog in the initial packed loader output', async (t) => {
  const fixture = await createConsumerFixture(t, { preloadDialog: 'inline' });
  const { verify, ...options } = await packConsumerCandidate(fixture);
  const { runPackedConsumer } = await import('../release/packed-consumer.mjs');
  await runPackedConsumer(options, {
    verify,
    runContract: async (inputs) => {
      await executeConsumerContract(inputs, {
        runBrowserSmoke: async () => ({}),
        async runLoaderBundleSmoke({ bundles, engine }) {
          for (const { bundler, outputs } of bundles) {
            const requested = [...outputs]
              .filter(([, chunk]) => chunk.entry || chunk.buttonModules.length > 0)
              .map(([file]) => file);
            assert.throws(
              () =>
                loaderBundleEvidence({
                  bundler,
                  engine,
                  outputs,
                  observation: {
                    hydrated: true,
                    shadowButtonRendered: true,
                    startupPageEmpty: true,
                  },
                  requested,
                  startupRequested: [],
                  blocked: [],
                  errors: [],
                }),
              /"otherComponents":\["ki-dialog"\]/u,
            );
          }
          throw new Error('inlined dialog rejected by both bundlers');
        },
      });
    },
  }).then(
    () => assert.fail('loader should reject the inlined dialog'),
    (error) =>
      assert.match(
        error.message,
        /^Packed Elements loader: inlined dialog rejected by both bundlers$/u,
      ),
  );
});

test('S3 both bundlers reject a packed button implementation reached by startup imports', async (t) => {
  const fixture = await createConsumerFixture(t, { preloadButton: true });
  const { verify, ...options } = await packConsumerCandidate(fixture);
  const { runPackedConsumer } = await import('../release/packed-consumer.mjs');
  await assert.rejects(
    runPackedConsumer(options, {
      verify,
      runContract: (inputs) =>
        executeConsumerContract(inputs, {
          runBrowserSmoke: async () => ({}),
          async runLoaderBundleSmoke({ bundles, engine }) {
            for (const bundle of bundles) {
              const requested = [...bundle.outputs.keys()];
              assert.throws(
                () =>
                  loaderBundleEvidence({
                    ...bundle,
                    engine,
                    requested,
                    startupRequested: [],
                    blocked: [],
                    errors: [],
                    observation: {
                      hydrated: true,
                      shadowButtonRendered: true,
                      startupPageEmpty: true,
                    },
                  }),
                /"startupImplementation":\["[^"]+\.js"\]/u,
                bundle.bundler,
              );
            }
            throw new Error('startup button implementation rejected by both bundlers');
          },
        }),
    }),
    /startup button implementation rejected by both bundlers/u,
  );
});

test('@spec:018-project-integrity-hardening S8 rejects a minified bare runtime import whose export target is absent', async (t) => {
  const fixture = await createConsumerFixture(t, { includeRuntime: false });

  const result = runQuickstart(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /runtime.*(?:absent|missing|export target)/iu);
});

test('@spec:018-project-integrity-hardening S8 rejects a tarball whose llms entry is a symbolic link', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-consumer-tar-entry-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const archiveRoot = join(root, 'archive');
  const packageRoot = join(archiveRoot, 'package');
  const archive = join(root, 'elements.tgz');
  await mkdir(packageRoot, { recursive: true });
  await writeFile(join(packageRoot, 'guidance.txt'), '# guidance\n', 'utf8');
  await symlink('guidance.txt', join(packageRoot, 'llms.txt'));
  const packed = spawnSync('tar', ['-czf', archive, '-C', archiveRoot, 'package'], {
    encoding: 'utf8',
  });
  assert.equal(packed.status, 0, diagnostic(packed));

  assert.throws(() => readPackedLlmsFromTarball(archive), /regular.*llms|llms.*regular/iu);
});

test('@spec:018-project-integrity-hardening S8 rejects an elements tarball that omits its documented llms file', async (t) => {
  const fixture = await createConsumerFixture(t, { packedLlms: false });

  const result = runQuickstart(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /packed llms|llms.*(?:missing|tarball)/iu);
});
