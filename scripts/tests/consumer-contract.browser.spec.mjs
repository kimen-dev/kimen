// @spec:018-project-integrity-hardening#S8
// @spec:167-loader-on-component-modules
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { bundleLoaderApplications, runLoaderBundleSmoke } from '../consumer-loader-bundles.mjs';
import { runPackedConsumer } from '../release/packed-consumer.mjs';
import {
  animatedElementsModule,
  createConsumerFixture,
  diagnostic,
  elementsModule,
  fixtureVersion,
  packConsumerCandidate,
  runConsumerContract,
} from './fixtures/consumer-contract.mjs';

import './consumer-theme.browser.spec.mjs';

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));

test('@spec:018-project-integrity-hardening S8 compiles every exported llms snippet from tarballs and renders a themed ki-button', async (t) => {
  const packages = ['@kimen/elements', '@kimen/tokens'];
  const installCommands = [`pnpm add ${packages.join(' ')}`, `npm i ${packages.join(' ')}`];
  const fixture = await createConsumerFixture(t, { installCommands });

  const result = runConsumerContract(fixture);

  assert.equal(result.status, 0, diagnostic(result));
  const report = JSON.parse(await readFile(fixture.report, 'utf8'));
  assert.equal(report.schemaVersion, 1);
  assert.deepEqual(
    report.installationExamples,
    installCommands.map((command) => ({ command, packages })),
  );
  assert.deepEqual(
    report.installationRuns,
    installCommands.map((command) => ({
      command,
      manager: command.split(' ')[0],
      status: 'passed',
    })),
  );
  assert.deepEqual(
    report.packages.map(({ name, source, workspaceLinked }) => ({
      name,
      source,
      workspaceLinked,
    })),
    [
      { name: '@kimen/elements', source: 'tarball', workspaceLinked: false },
      { name: '@kimen/tokens', source: 'tarball', workspaceLinked: false },
    ],
  );
  assert.equal(report.snippets.length, 2);
  assert.deepEqual(
    report.snippets.map(({ language, status }) => ({ language, status })),
    [
      { language: 'ts', status: 'passed' },
      { language: 'js', status: 'passed' },
    ],
  );
  assert.deepEqual(
    {
      customElementDefined: report.browser.customElementDefined,
      engine: report.browser.engine,
      executedSnippetCount: report.browser.executedSnippetCount,
      shadowButtonRendered: report.browser.shadowButtonRendered,
      tagName: report.browser.tagName,
      themeResolved: report.browser.themeResolved,
      themeCustomPropertiesResolved: report.browser.themeCustomPropertiesResolved,
      httpRequestPolicyEnforced: report.browser.httpRequestPolicyEnforced,
      networkPolicyScope: report.browser.networkPolicyScope,
      webSocketPolicyEnforced: report.browser.webSocketPolicyEnforced,
    },
    {
      customElementDefined: true,
      engine: 'chromium',
      executedSnippetCount: 2,
      shadowButtonRendered: true,
      tagName: 'ki-button',
      themeResolved: true,
      themeCustomPropertiesResolved: true,
      httpRequestPolicyEnforced: true,
      networkPolicyScope: ['http(s)-requests', 'websocket'],
      webSocketPolicyEnforced: true,
    },
  );
  // The loader, bundled by an application with esbuild and with Vite.
  assert.deepEqual(report.loader, [
    {
      bundler: 'esbuild',
      engine: 'chromium',
      componentChunkLoaded: true,
      shadowButtonRendered: true,
      hydrated: true,
      startupPageEmpty: true,
      startupImplementationRequested: false,
      blockedRequests: [],
      pageErrors: [],
    },
    {
      bundler: 'vite',
      engine: 'chromium',
      componentChunkLoaded: true,
      shadowButtonRendered: true,
      hydrated: true,
      startupPageEmpty: true,
      startupImplementationRequested: false,
      blockedRequests: [],
      pageErrors: [],
    },
  ]);

  const installedElements = join(fixture.consumer, 'node_modules/@kimen/elements/package.json');
  const installedPackage = JSON.parse(await readFile(installedElements, 'utf8'));
  assert.equal(installedPackage.version, fixtureVersion);
  assert.equal(
    await readFile(join(dirname(installedElements), 'dist/private.js'), 'utf8'),
    elementsModule,
  );

  const installedRealpath = await realpath(dirname(installedElements));
  const fixtureRealpath = await realpath(fixture.root);
  assert.equal(
    relative(repositoryRoot, installedRealpath).split(sep)[0] === '..',
    true,
    `installed package escaped into the workspace: ${installedRealpath}`,
  );
  assert.equal(installedRealpath.startsWith(fixtureRealpath + sep), true);
});

test('@spec:018-project-integrity-hardening S8 loads every documented token stylesheet before rendering the button', async (t) => {
  // Each stylesheet carries one of the two tokens the button consumes, so the
  // theme only resolves when both documented imports reach the page.
  const fixture = await createConsumerFixture(t, {
    tokenStyles: ':root { --ki-button-secondary-neutral-rest-bg: rgb(12, 34, 56); }\n',
    pageContractStyles: ':root { --ki-button-secondary-neutral-rest-fg: rgb(250, 251, 252); }\n',
  });

  const result = runConsumerContract(fixture);

  assert.equal(result.status, 0, diagnostic(result));
  const report = JSON.parse(await readFile(fixture.report, 'utf8'));
  assert.equal(report.browser.themeResolved, true);
});

test('@spec:018-project-integrity-hardening S8 observes a token override on a button that fades its background', async (t) => {
  assert.notEqual(animatedElementsModule, elementsModule);
  const fixture = await createConsumerFixture(t, { buttonModule: animatedElementsModule });

  const result = runConsumerContract(fixture);

  assert.equal(result.status, 0, diagnostic(result));
  const report = JSON.parse(await readFile(fixture.report, 'utf8'));
  assert.equal(report.browser.themeTokenOverrideResolved, true);
});

test('@spec:018-project-integrity-hardening S8 rejects a documented theme stylesheet without the consumed button tokens', async (t) => {
  const fixture = await createConsumerFixture(t, {
    tokenStyles:
      '/* --ki-button-secondary-neutral-rest-bg: hotpink; --ki-button-secondary-neutral-rest-fg: white; */\n:root { --unrelated-token: hotpink; }\n',
  });

  const result = runConsumerContract(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /theme.*(?:token|stylesheet)|button.*token/iu);
});

test('@spec:018-project-integrity-hardening S8 rejects a snippet that tries to manufacture missing theme sentinels', async (t) => {
  const fixture = await createConsumerFixture(t, {
    javascriptSnippet: [
      "document.documentElement.style.setProperty('--ki-button-secondary-neutral-rest-bg', 'rgb(12, 34, 56)');",
      "document.documentElement.style.setProperty('--ki-button-secondary-neutral-rest-fg', 'rgb(250, 251, 252)');",
      "document.body.append(document.createElement('ki-button'));",
    ].join('\n'),
    tokenStyles: ':root { --unrelated-token: hotpink; }\n',
  });

  const result = runConsumerContract(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /theme.*(?:sentinel|token|stylesheet)|button.*token/iu);
});

test('@spec:018-project-integrity-hardening S8 rejects an unhandled asynchronous snippet error even after registration', async (t) => {
  const fixture = await createConsumerFixture(t, {
    javascriptSnippet: [
      "document.body.append(document.createElement('ki-button'));",
      "Promise.reject(new Error('late snippet failure'));",
    ].join('\n'),
  });

  const result = runConsumerContract(fixture);

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /page error|unhandled|late snippet failure/iu);
});

// Run the production builders on the actual package before testing how the
// installed tarballs behave in the isolated consumer.
test('S3: esbuild and Vite request only the displayed button component', async (t) => {
  const consumerDirectory = await mkdtemp(join(tmpdir(), 'kimen-loader-contract-'));
  t.after(() => rm(consumerDirectory, { force: true, recursive: true }));
  const packages = join(consumerDirectory, 'node_modules/@kimen');
  await mkdir(packages, { recursive: true });
  await symlink(join(repositoryRoot, 'packages/elements'), join(packages, 'elements'));

  const bundles = await bundleLoaderApplications({ consumerDirectory });
  const evidence = await runLoaderBundleSmoke({
    bundles,
    engine: process.env.KIMEN_BROWSER_ENGINE ?? 'chromium',
  });

  assert.deepEqual(
    evidence.map(({ bundler, componentChunkLoaded, shadowButtonRendered }) => ({
      bundler,
      componentChunkLoaded,
      shadowButtonRendered,
    })),
    [
      { bundler: 'esbuild', componentChunkLoaded: true, shadowButtonRendered: true },
      { bundler: 'vite', componentChunkLoaded: true, shadowButtonRendered: true },
    ],
  );
});

test('S3: the packed consumer rejects a loader that requests an undisplayed component in esbuild and Vite', async (t) => {
  const fixture = await createConsumerFixture(t, { preloadDialog: true });
  const { verify, ...options } = await packConsumerCandidate(fixture);
  await assert.rejects(runPackedConsumer(options, { verify }), (error) => {
    const diagnostics = error.message.split('\n');
    for (const bundler of ['esbuild', 'vite']) {
      const line = diagnostics.find((entry) => entry.includes(`the ${bundler} bundle`));
      assert.ok(line, error.message);
      const evidence = JSON.parse(line.slice(line.indexOf('{')));
      assert.equal(evidence.componentChunkLoaded, true);
      assert.equal(evidence.shadowButtonRendered, true);
      assert.deepEqual(evidence.pageErrors, []);
      assert.equal(evidence.otherComponentChunks.length, 1);
      assert.match(evidence.otherComponentChunks[0], /(?:^|\/)ki-dialog[^/]*\.js$/u);
    }
    return true;
  });
});

test('S3: the packed consumer rejects code for an undisplayed component in both initial bundles', async (t) => {
  const fixture = await createConsumerFixture(t, { preloadDialog: 'inline' });
  const { verify, ...options } = await packConsumerCandidate(fixture);
  await assert.rejects(runPackedConsumer(options, { verify }), (error) => {
    for (const bundler of ['esbuild', 'vite']) {
      const line = error.message
        .split('\n')
        .find((entry) => entry.includes(`the ${bundler} bundle`));
      assert.ok(line, error.message);
      const evidence = JSON.parse(line.slice(line.indexOf('{')));
      assert.equal(evidence.componentChunkLoaded, true);
      assert.equal(evidence.shadowButtonRendered, true);
      assert.deepEqual(evidence.otherComponentChunks, []);
      assert.deepEqual(evidence.otherComponents, ['ki-dialog']);
    }
    return true;
  });
});

for (const [imports, preloadButton] of [
  ['static', true],
  ['dynamic', 'dynamic'],
  ['deferred', 'deferred'],
  ['interval', 'interval'],
]) {
  test(`S3: both packed loader bundles reject a button fetched by ${imports} startup imports`, async (t) => {
    const fixture = await createConsumerFixture(t, { preloadButton });
    const { verify, ...options } = await packConsumerCandidate(fixture);
    await assert.rejects(runPackedConsumer(options, { verify }), (error) => {
      for (const bundler of ['esbuild', 'vite']) {
        const line = error.message
          .split('\n')
          .find((entry) => entry.includes(`the ${bundler} bundle`));
        assert.ok(line, error.message);
        const evidence = JSON.parse(line.slice(line.indexOf('{')));
        assert.equal(evidence.shadowButtonRendered, false);
        assert.deepEqual(evidence.pageErrors, []);
        assert.ok(evidence.startupImplementation.length > 0, line);
        assert.equal(evidence.startupPageEmpty, true);
      }
      return true;
    });
  });
}
