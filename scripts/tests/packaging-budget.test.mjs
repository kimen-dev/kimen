// @spec:068-component-discovery
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import ts from 'typescript';
import {
  createSizeLimitConfig,
  renderCompositeEntry,
  runSizeLimit,
} from '../../packages/elements/scripts/run-size-limit.mjs';
import { SSR_CLIENT_BROTLI_ALLOWANCE } from '../../packages/elements/scripts/ssr-policy.mjs';
import { runtimeExportName } from '../../packages/elements/scripts/write-loader.mjs';
import { LOADER_APPLICATION, workspaceBundlers } from '../consumer-loader-bundles.mjs';
import { checkPackaging, createAttwPlan } from '../gates/check-packaging.mjs';
import { deriveBundleSizeBudgets } from '../lib/bundle-size-budget.mjs';
import { packageContentBudget, packageContentRules } from '../lib/package-contents.mjs';
import { releasePackages } from '../release/release-plan.mjs';
import { builtPackageOutputs } from '../release/stage-package.mjs';

const components = ['ki-alpha', 'ki-beta', 'ki-gamma'].map((tag) => ({
  tag,
  publicSubpath: `./${tag}`,
  distModule: `./dist/components/${tag}.js`,
  budgetGroup: tag === 'ki-alpha' || tag === 'ki-beta' ? 'ki-alpha-beta' : 'default',
}));
const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url));

test('packaging-budget scenario labels refer to the component discovery contract', async () => {
  const [feature, source] = await Promise.all([
    readFile(join(workspaceRoot, 'specs/068-component-discovery/feature.feature'), 'utf8'),
    readFile(new URL(import.meta.url), 'utf8'),
  ]);
  const declared = new Set([...feature.matchAll(/^\s*# (S\d+)$/gmu)].map(([, id]) => id));
  for (const [, id] of source.matchAll(/\btest\(['"](S\d+)\b/gu)) {
    assert.ok(declared.has(id), `spec 068 has no ${id}`);
  }
});

test('ATTW component entrypoints are derived and sorted from inventory', () => {
  const plan = createAttwPlan(components);

  assert.deepEqual(plan.componentEntrypoints, ['./ki-alpha', './ki-beta', './ki-gamma']);
  assert.deepEqual(plan.rootEntrypoints, ['.']);
  assert.deepEqual(plan.loaderEntrypoints, ['./loader', './register']);
});

test('the generated explainer data does not ship a duplicate copy in a source map', async () => {
  const module = 'dist/generated/scenes/explainer.js';
  const generated = join(workspaceRoot, 'packages/catalog', module);
  assert.match(await readFile(generated, 'utf8'), /export const entry/u);
  assert.doesNotMatch(await readFile(generated, 'utf8'), /sourceMappingURL/u);
  assert.equal(existsSync(`${generated}.map`), false);
});

test('the release guide says no package publishes a source map, and how each build leaves them out', async () => {
  const guide = await readFile(join(workspaceRoot, 'docs/releasing.md'), 'utf8');
  assert.match(guide, /No package publishes a source map/u);
  assert.match(
    guide,
    /\[`scripts\/lib\/unpublished-source-maps\.mjs`\]\(\.\.\/scripts\/lib\/unpublished-source-maps\.mjs\)/u,
  );
});

test('the changelog attributes capability binding to Linux release CI', async () => {
  const note = await readFile(join(workspaceRoot, 'changes/release-tarball-validation.md'), 'utf8');
  const binding = note.split('\n').filter((line) => /bind.*capability evidence/u.test(line));
  assert.equal(binding.length, 1);
  assert.match(binding[0], /Linux release CI/u);
  assert.match(note, /local audit diagnostic/u);
});

test('packaging reports both publint failures and still checks Angular types', async () => {
  const calls = [];
  await assert.rejects(
    checkPackaging({
      workspaceRoot,
      checkInventory: () => undefined,
      discoverInventory: () => components,
      discoverAnimationEntrypoints: () => ['./ki-scene-process'],
      execute(_command, args) {
        calls.push(args);
        if (args[1] === 'publint' && ['packages/tokens', 'packages/react'].includes(args[2])) {
          throw new Error(`publint failed for ${args[2]}`);
        }
      },
    }),
    /publint failed for packages\/tokens[\s\S]*publint failed for packages\/react/u,
  );
  assert.ok(calls.some((args) => args[1] === 'attw' && args[3] === 'packages/angular/dist'));
});

test('S1: packaging invokes publint once per publishable package and checks every component in one ATTW batch', async () => {
  const calls = [];
  await checkPackaging({
    workspaceRoot,
    execute(command, args, cwd) {
      calls.push({ command, args, cwd });
    },
  });

  assert.deepEqual(
    calls.filter(({ args }) => args[1] === 'publint').map(({ args }) => args[2]),
    [
      'packages/react-native',
      'packages/tokens',
      'packages/elements',
      'packages/catalog',
      'packages/kimen',
      'packages/emitter',
      'packages/adapter-a2ui',
      'packages/adapter-mcp-apps',
      'packages/mcp-server',
      'packages/animation',
      'packages/react',
      'packages/vue',
      'packages/angular/dist',
    ],
  );
  const native = JSON.parse(
    await readFile(join(workspaceRoot, 'packages/react-native/package.json'), 'utf8'),
  );
  const nativeAttw = calls.find(
    ({ args }) => args[1] === 'attw' && args[3] === 'packages/react-native',
  );
  assert.ok(nativeAttw);
  assert.deepEqual(
    nativeAttw.args.slice(nativeAttw.args.indexOf('--entrypoints') + 1),
    Object.keys(native.exports).map((entry) =>
      entry === './icons/*' ? './icons/circle-check' : entry,
    ),
  );
  const animationAttw = calls.filter(
    ({ args }) => args[1] === 'attw' && args[3] === 'packages/animation',
  );
  assert.equal(animationAttw.length, 1);
  const sceneSubpaths = (
    await readdir(`${workspaceRoot}/packages/animation/src/components`, { withFileTypes: true })
  )
    .filter(
      (entry) =>
        entry.isDirectory() &&
        (entry.name === 'ki-explainer' || entry.name.startsWith('ki-scene-')),
    )
    .map(({ name }) => `./${name}`)
    .sort();
  const animationArgs = animationAttw[0].args;
  assert.deepEqual(animationArgs.slice(animationArgs.indexOf('--entrypoints') + 1), [
    '.',
    './loader',
    ...sceneSubpaths,
  ]);
  assert.ok(
    calls.some(
      ({ command, args }) =>
        command === 'node' &&
        args.join(' ') === 'scripts/gates/check-packed-manifest.mjs --animation',
    ),
  );
  assert.ok(
    calls.some(
      ({ args }) => args[1] === 'attw' && args[3] === 'packages/react' && args.includes('./next'),
    ),
  );
  assert.ok(calls.some(({ args }) => args.includes('scripts/tests/react-packed.test.mjs')));
  // Each wrapper is checked as it packs, at its root and one per-component subpath.
  for (const directory of ['packages/react', 'packages/vue']) {
    assert.ok(
      calls.some(
        ({ args }) => args[1] === 'attw' && args[3] === directory && args.includes('./ki-button'),
      ),
      directory,
    );
  }
  assert.ok(
    calls.some(
      ({ args }) => args.join(' ') === 'exec attw --pack packages/angular/dist --profile esm-only',
    ),
  );
  const componentAttw = calls.filter(
    ({ args }) =>
      args[1] === 'attw' &&
      args[3] === 'packages/elements' &&
      args.some((arg) => arg.startsWith('./ki-')),
  );
  assert.equal(componentAttw.length, 1);
  const expectedSubpaths = (
    await readdir(`${workspaceRoot}/packages/elements/src/components`, {
      withFileTypes: true,
    })
  )
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => `./${name}`)
    .sort();
  assert.deepEqual(
    componentAttw[0].args.filter((argument) => argument.startsWith('./ki-')),
    expectedSubpaths,
  );
});

// The elements build names every file its declarations import (see
// scripts/lib/declaration-specifiers.mjs), so no entrypoint needs a rule
// switched off. An exemption here is how unresolved types shipped unnoticed:
// the checker ran, and was told not to look.
test('packaging type-checks all elements and representative glyph entrypoints', async () => {
  const calls = [];
  await checkPackaging({
    workspaceRoot,
    execute(command, args, cwd) {
      calls.push({ command, args, cwd });
    },
  });

  const elementsAttw = calls.filter(
    ({ args }) => args[1] === 'attw' && args.includes('packages/elements'),
  );
  assert.equal(elementsAttw.length, 1);
  const { args } = elementsAttw[0];
  const entrypoints = args.slice(args.indexOf('--entrypoints') + 1);
  assert.deepEqual(entrypoints.slice(0, 3), ['.', './loader', './register']);
  assert.ok(entrypoints.some((path) => path.startsWith('./ki-')));
  assert.deepEqual(
    entrypoints.filter((path) => path.startsWith('./icons/')),
    ['./icons/circle-check', './icons/alert-triangle'],
  );
  assert.deepEqual(
    entrypoints.filter((path) => path.startsWith('./locale')),
    ['./locale', './locales/es'],
  );
  assert.equal(args.includes('--ignore-rules'), false, args.join(' '));
});

test('S4: a component with no size allowance leaves every shipped limit unchanged', () => {
  const compressed = ['raw', 'gzip', 'brotli'];
  const expectedMetrics = {
    mcpApps: compressed,
    mcpAppsData: compressed,
    mcpAppsForm: compressed,
    mcpServer: compressed,
    genuiHost: compressed,
    tokenStylesheets: ['onmars', 'material3', 'base'],
    tokenSheets: ['core', 'buttonPage', 'tenComponentPage', 'tagSheet', 'anchorButton'],
    pages: ['button', 'tenComponents'],
    fullSheetPages: ['button', 'tenComponents'],
  };
  const limits = deriveBundleSizeBudgets([]);
  for (const [target, metrics] of Object.entries(expectedMetrics)) {
    for (const metric of metrics) {
      const limit = limits[target]?.[metric];
      assert.ok(Number.isSafeInteger(limit) && limit > 0, `${target}.${metric} needs a budget`);
    }
  }
  assert.deepEqual(deriveBundleSizeBudgets([{ tag: 'ki-alpha', metadata: {} }]), limits);
});

test('S4: each metric receives only its explicitly declared marginal byte allowances', () => {
  const first = {
    tag: 'ki-alpha',
    metadata: {
      sizeBudget: {
        mcpApps: { raw: 1200, gzip: 180, brotli: 165 },
        mcpAppsData: { raw: 350 },
        mcpAppsForm: { raw: 700 },
        mcpServer: { raw: 1300, gzip: 190, brotli: 175 },
        genuiHost: { raw: 81 },
        tokenStylesheets: { onmars: 100, material3: 50, base: 58 },
        tokenTagSheet: { brotli: 200 },
        pages: { tenComponents: 40 },
        fullSheetPages: { button: 30 },
        marginal: { brotli: 9_000 },
      },
    },
  };
  const second = {
    tag: 'ki-beta',
    metadata: { sizeBudget: { mcpApps: { raw: 1000 }, tokenStylesheets: { onmars: 70 } } },
  };

  const base = deriveBundleSizeBudgets([]);
  const expected = globalThis.structuredClone(base);
  expected.mcpApps.raw += 2200;
  expected.mcpApps.gzip += 180;
  expected.mcpApps.brotli += 165;
  expected.mcpAppsData.raw += 350;
  expected.mcpAppsForm.raw += 700;
  expected.mcpServer.raw += 1300;
  expected.mcpServer.gzip += 190;
  expected.mcpServer.brotli += 175;
  expected.genuiHost.raw += 81;
  expected.tokenStylesheets.onmars += 170;
  expected.tokenStylesheets.material3 += 50;
  expected.tokenStylesheets.base += 58;
  expected.pages.tenComponents += 40;
  expected.fullSheetPages.button += 30;

  assert.deepEqual(deriveBundleSizeBudgets([first, second]), expected);
});

test('MCP budgets include the reviewed marginal bytes of opted-in Animation scenes', () => {
  const allowance = { raw: 1600, gzip: 240, brotli: 200 };
  const optedIn = {
    tag: 'ki-scene-aggregate',
    metadata: { catalog: true, sizeBudget: { inventory: { mcpServer: allowance } } },
  };
  const privateScene = {
    ...optedIn,
    tag: 'ki-scene-custom',
    metadata: { ...optedIn.metadata, catalog: false },
  };
  const base = deriveBundleSizeBudgets([]);
  assert.deepEqual(deriveBundleSizeBudgets([], [optedIn, privateScene]), {
    ...base,
    mcpServer: {
      raw: base.mcpServer.raw + allowance.raw,
      gzip: base.mcpServer.gzip + allowance.gzip,
      brotli: base.mcpServer.brotli + allowance.brotli,
    },
  });
});

test('standalone packaging re-enters through the isolated cache environment', async () => {
  const manifest = JSON.parse(await readFile(`${workspaceRoot}/package.json`, 'utf8'));

  assert.match(
    manifest.scripts.packaging,
    /^bash scripts\/gates\/cache-env\.sh -- node scripts\/gates\/check-packaging\.mjs$/u,
  );
});

// The budgets gate (nx run-many -t size) weighs a browser GenUI host: the
// packed catalog bundled for validateUiSpec and renderUiSpec, against the
// genuiHost base, so neither the guidance prose nor classic zod returns.
test('the catalog size target weighs a GenUI host built from its packed tarball', async () => {
  const manifest = JSON.parse(
    await readFile(`${workspaceRoot}/packages/catalog/package.json`, 'utf8'),
  );
  const nx = JSON.parse(await readFile(`${workspaceRoot}/nx.json`, 'utf8'));

  assert.equal(manifest.scripts.size, 'node scripts/host-weight.mjs');
  assert.deepEqual(manifest.nx.targets.size.inputs, ['default', '^default', 'componentBudget']);
  assert.deepEqual(nx.targetDefaults.size.dependsOn, ['build']);
  assert.ok(
    nx.namedInputs.componentBudget.includes('{workspaceRoot}/scripts/lib/bundle-size-budget.mjs'),
  );
});

test('elements Nx build cache owns every generated directory shipped by the package', async () => {
  const manifest = JSON.parse(
    await readFile(`${workspaceRoot}/packages/elements/package.json`, 'utf8'),
  );
  const outputs = new Set(manifest.nx.targets.build.outputs);
  const inputs = new Set(manifest.nx.targets.build.inputs);

  for (const directory of ['dist', 'generated', 'loader']) {
    assert.equal(
      outputs.has(`{projectRoot}/${directory}`),
      true,
      `${directory} must be restored by an Nx build cache hit`,
    );
  }
  assert.equal(inputs.has('!{projectRoot}/loader/**'), true);
});

// tsc writes its incremental state (*.tsbuildinfo) where tsBuildInfoFile says,
// by default into outDir: inside a packed directory it reaches every consumer,
// as it did in six packages at 0.2.1. Outside one, Nx must restore it with
// dist, or a cache hit pairs restored output with build info from another
// build and tsc -b skips files it should emit.
test('no release package writes TypeScript build info into what it packs, and Nx caches it with dist', async () => {
  const nx = JSON.parse(await readFile(`${workspaceRoot}/nx.json`, 'utf8'));
  const writers = [];
  for (const [name, manifestPath] of releasePackages) {
    const directory = join(workspaceRoot, dirname(manifestPath));
    const configPath = join(directory, 'tsconfig.json');
    if (!existsSync(configPath)) continue;
    const parsed = ts.getParsedCommandLineOfConfigFile(configPath, undefined, {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) =>
        assert.fail(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')),
    });
    const buildInfo = ts.getTsBuildInfoEmitOutputFilePath(parsed.options);
    if (buildInfo === undefined) continue;
    writers.push(name);
    // No package publishes a source map (#827). Only Animation's build still
    // writes maps, which this repository's tools read; its package.json
    // `files` leaves them out (spec 151 S13).
    assert.equal(
      parsed.options.sourceMap === true,
      name === '@kimen/animation',
      `${name} must not emit source maps`,
    );
    const path = relative(directory, buildInfo);
    const manifest = JSON.parse(await readFile(join(workspaceRoot, manifestPath), 'utf8'));
    const packed = Object.hasOwn(builtPackageOutputs, name)
      ? [builtPackageOutputs[name]]
      : manifest.files;
    for (const entry of packed) {
      assert.equal(
        path === entry || path.startsWith(`${entry}/`),
        false,
        `${name} writes its build info ${path} into the packed ${entry}`,
      );
    }
    const outputs = manifest.nx?.targets?.build?.outputs ?? nx.targetDefaults.build.outputs;
    assert.equal(
      outputs.includes(`{projectRoot}/${path}`),
      true,
      `${name} Nx build outputs must restore ${path} together with dist`,
    );
  }
  assert.deepEqual(writers, [
    '@kimen/animation',
    '@kimen/catalog',
    '@kimen/emitter',
    '@kimen/adapter-a2ui',
    '@kimen/adapter-mcp-apps',
    '@kimen/react',
    '@kimen/vue',
  ]);
});

// Founder decision of 2026-11-25: @kimen/elements publishes its ESM entry
// points only. The Stencil collection, the CommonJS build and the browser
// build in dist/kimen (which the site still serves) are not published, and
// no manifest field points at them.
test('elements publishes no collection, CommonJS or CDN build', async () => {
  const manifest = JSON.parse(
    await readFile(`${workspaceRoot}/packages/elements/package.json`, 'utf8'),
  );
  for (const field of ['main', 'collection', 'collection:main', 'unpkg', 'jsdelivr', 'browser']) {
    assert.equal(Object.hasOwn(manifest, field), false, `${field} must not be declared`);
  }
  for (const entry of manifest.files) {
    assert.doesNotMatch(
      entry,
      /^(?:dist|loader)$|^dist\/(?:cjs|collection|kimen)\b|\.cjs\.js$/u,
      `${entry} would publish an unpublished build`,
    );
  }
  assert.equal(JSON.stringify(manifest.exports).includes('require'), false);
  assert.equal(
    manifest.sideEffects.some((pattern) => pattern.includes('/cjs/')),
    false,
  );
  const stencil = await readFile(`${workspaceRoot}/packages/elements/stencil.config.ts`, 'utf8');
  assert.match(stencil, /type: 'dist',[^}]*collectionDir: null/u);
});

test('each release package has positive tarball and unpacked size budgets', () => {
  assert.deepEqual(new Set(Object.keys(packageContentRules)), new Set(releasePackages.keys()));
  for (const [name, { budget }] of Object.entries(packageContentRules)) {
    for (const metric of ['packed', 'unpacked']) {
      const limit = budget?.[metric];
      assert.ok(Number.isSafeInteger(limit) && limit > 0, `${name} needs a ${metric} size budget`);
    }
  }
});

test('the published Stencil 4.45.6 output fits the unpacked caps with release metadata headroom', () => {
  const measured = [
    // Without their source maps (#827).
    ['@kimen/elements', 11_150_155],
    ['@kimen/animation', 2_533_387],
    ['@kimen/adapter-mcp-apps', 3_035_326],
  ];
  const overBudget = measured.filter(
    ([name, bytes]) => packageContentBudget(name).unpacked < bytes + 64,
  );
  assert.deepEqual(overBudget, []);
});

test('packed MCP Apps fits the refreshed bundled-zlib measurement plus metadata headroom', () => {
  // Without its source maps (#827), with pinned gzip.
  const measured = 741_023;
  assert.ok(packageContentBudget('@kimen/adapter-mcp-apps').packed >= measured + 64);
});

// Since #865 the loader carries the registration graph, so a scan fetches a
// component's internal dependencies with it and defines them together. Since
// #866 it also imports the glyphs a scan names. Against the legacy loader that
// costs 4,338 B minified, 1,581 B gzip and 1,391 B Brotli (CI zlib); the
// allowance keeps 64 B above each measurement.
const LOADER_GRAPH_ALLOWANCE = { minified: 4_402, gzip: 1_645, brotli: 1_455 };

test('the legacy Elements loader application grows only by the registration graph', async () => {
  const elementsRoot = join(workspaceRoot, 'packages/elements');
  const [template, barrel, shims] = await Promise.all([
    readFile(new URL('fixtures/elements-legacy-loader.js.txt', import.meta.url), 'utf8'),
    readFile(join(elementsRoot, 'dist/components/index.js'), 'utf8'),
    readdir(join(elementsRoot, 'loader/register')),
  ]);
  // Use the pre-spec-304 entry with the very same shims and runtime as the build under test.
  const dispatch = shims
    .map((shim) => shim.slice(0, -3))
    .sort((left, right) => left.localeCompare(right))
    .map((tag) => `  ${JSON.stringify(tag)}: () => import("./register/${tag}.js"),`)
    .join('\n');
  const baseline = template
    .replaceAll('  /* MODULES */', dispatch)
    .replaceAll('/* NONCE */', runtimeExportName(barrel));
  const esbuild = await workspaceBundlers().esbuild();
  const options = {
    absWorkingDir: elementsRoot,
    stdin: { contents: LOADER_APPLICATION, resolveDir: elementsRoot, sourcefile: 'main.js' },
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'browser',
    // Keep symbol names stable when comparing the two equivalent loader entries.
    minifySyntax: true,
    minifyWhitespace: true,
    target: 'es2022',
    write: false,
    outdir: 'dist',
  };
  const measure = async ({ outputFiles }) => {
    const entry = outputFiles.find(({ path }) => path.endsWith('/stdin.js'));
    assert.ok(entry, 'the loader application has an entry chunk');
    // esbuild assigns short names from the full split graph. Compare the entry
    // with names assigned again from that entry alone.
    const { code } = await esbuild.transform(entry.text, {
      format: 'esm',
      minifyIdentifiers: true,
    });
    return {
      minified: entry.contents.length,
      gzip: gzipSync(code).length,
      brotli: brotliCompressSync(code).length,
    };
  };
  const reference = await esbuild.build({
    ...options,
    plugins: [
      {
        name: 'pre-registration-loader',
        setup(build) {
          build.onLoad({ filter: /[/\\]loader[/\\]index\.js$/ }, () => ({
            contents: baseline,
            resolveDir: join(elementsRoot, 'loader'),
          }));
        },
      },
    ],
  });
  const measured = await measure(await esbuild.build(options));
  const legacy = await measure(reference);
  assert.deepEqual(Object.keys(measured), ['minified', 'gzip', 'brotli']);
  for (const [metric, bytes] of Object.entries(legacy)) {
    const limit = bytes + LOADER_GRAPH_ALLOWANCE[metric];
    assert.ok(
      measured[metric] <= limit,
      `${metric} grew from ${bytes} B to ${measured[metric]} B, over the ${limit} B limit`,
    );
  }
});

test('size budgets derive defaults and one entry per declared composite group', () => {
  const groups = [{ id: 'ki-alpha-beta', members: ['ki-alpha', 'ki-beta'] }];
  const config = createSizeLimitConfig({ components, groups });

  assert.equal(config.length, 4);
  assert.deepEqual(
    config.map(({ name }) => name),
    [
      'ki-alpha-beta marginal cost (runtime excluded)',
      'ki-alpha-beta worst case (full Stencil runtime)',
      'ki-gamma marginal cost (runtime excluded)',
      'ki-gamma worst case (full Stencil runtime)',
    ],
  );
  assert.deepEqual(config[0].path, ['dist/components/ki-alpha.js', 'dist/components/ki-beta.js']);
  assert.equal(config[0].limit, '8700 B');
  assert.equal(config[1].limit, '15274 B');
});

test('a composite takes its largest reviewed marginal ceiling without changing other ceilings', () => {
  const groups = [{ id: 'ki-alpha-beta', members: ['ki-alpha', 'ki-beta'] }];
  const metadataByTag = new Map([
    ['ki-alpha', { sizeBudget: { marginal: { brotli: 9_200 } } }],
    ['ki-beta', { sizeBudget: { marginal: { brotli: 9_100 } } }],
    ['ki-gamma', { sizeBudget: { marginal: { brotli: 8_600 } } }],
  ]);
  const config = createSizeLimitConfig({ components, groups, metadataByTag });

  assert.deepEqual(
    config.map(({ limit }) => limit),
    ['9200 B', '15274 B', '8700 B', '15274 B'],
  );
});

test('a gzip ceiling declared outside Select produces an enforced check', () => {
  const config = createSizeLimitConfig({
    components: [{ tag: 'ki-popover', budgetGroup: 'default' }],
    groups: [],
    metadataByTag: new Map([['ki-popover', { sizeBudget: { marginal: { gzip: 1 } } }]]),
  });

  assert.deepEqual(
    config.find((check) => check.gzip),
    {
      name: 'ki-popover marginal gzip (runtime excluded)',
      path: 'dist/components/ki-popover.js',
      ignore: ['./stencil-client.js'],
      gzip: true,
      limit: '1 B',
    },
  );
});

test('Spec 005 caps the startup pair and managed-position entry independently', () => {
  const groups = [{ id: 'ki-select', members: ['ki-select', 'ki-option'] }];
  const components = groups[0].members.map((tag) => ({ tag, budgetGroup: 'ki-select' }));
  const config = createSizeLimitConfig({
    components,
    groups,
    compositeEntries: { 'ki-select': '/tmp/ki-select-composite.ts' },
    metadataByTag: new Map([
      [
        'ki-select',
        {
          sizeBudget: {
            marginal: { brotli: 6_200, gzip: 9_500, managedPositionFallbackGzip: 3_240 },
            worstCase: { brotli: 12_824 },
          },
        },
      ],
    ]),
  });

  assert.equal(config[0].limit, '6200 B');
  assert.equal(config[1].limit, `${12_824 + SSR_CLIENT_BROTLI_ALLOWANCE} B`);
  const gzip = config.filter((check) => check.gzip);
  assert.deepEqual(
    gzip.map(({ path, entry, ignore, limit }) => ({ path, entry, ignore, limit })),
    [
      {
        path: '/tmp/ki-select-composite.ts',
        entry: ['ki-select-composite'],
        ignore: ['./stencil-client.js'],
        limit: '9500 B',
      },
      {
        path: '/tmp/ki-select-composite.ts',
        entry: ['ki-select-managed-position'],
        ignore: ['./stencil-client.js'],
        limit: '3240 B',
      },
    ],
  );
});

test('Number Input uses its reviewed Brotli caps with the SSR runtime allowance', () => {
  const [marginal, standalone] = createSizeLimitConfig({
    components: [{ tag: 'ki-number-input', budgetGroup: 'default' }],
    groups: [],
  });
  assert.equal(marginal.limit, '6469 B');
  assert.equal(standalone.limit, `${12_742 + SSR_CLIENT_BROTLI_ALLOWANCE} B`);
});

test('calendar and form consumer caps reserve 64 bytes above their reviewed Brotli measurements', async () => {
  const measurements = {
    'ki-calendar': [25_473, 31_840],
    'ki-date-picker': [11_484, 20_959],
    'ki-form': [45_041, 54_289],
    'ki-wizard': [45_744, 55_065],
  };
  const groups = [{ id: 'ki-calendar', members: ['ki-calendar', 'ki-calendar-event'] }];
  const tags = [...Object.keys(measurements), 'ki-calendar-event'];
  const metadataByTag = new Map(
    await Promise.all(
      tags.map(async (tag) => [
        tag,
        JSON.parse(
          await readFile(
            join(workspaceRoot, 'packages/elements/src/components', tag, 'component.json'),
            'utf8',
          ),
        ),
      ]),
    ),
  );
  const componentsWithCalendar = tags.map((tag) => ({
    tag,
    budgetGroup: groups[0].members.includes(tag) ? 'ki-calendar' : 'default',
  }));
  for (const [onlyTag, bytes] of Object.entries(measurements)) {
    const config = createSizeLimitConfig({
      components: componentsWithCalendar,
      groups,
      onlyTag,
      metadataByTag,
    });
    assert.deepEqual(
      config.map(({ limit }) => limit),
      bytes.map((size) => `${size + 64} B`),
    );
  }
});

const approvedStartupCaps = new Map([
  ['ki-form', [45_105, 54_353]],
  ['ki-wizard', [45_808, 55_129]],
]);

for (const tag of ['ki-calendar', 'ki-date-picker', ...approvedStartupCaps.keys()]) {
  test(`${tag} production bundles fit their approved Brotli caps`, async (t) => {
    const results = await runSizeLimit({ workspaceRoot, onlyTag: tag, reportSizes: true });
    assert.equal(results.length, 2);
    const approved = approvedStartupCaps.get(tag);
    if (approved) {
      assert.deepEqual(
        results.map(({ sizeLimit }) => sizeLimit),
        approved,
      );
    }
    for (const { name, size, sizeLimit } of results) {
      assert.ok(Number.isSafeInteger(size) && size > 0, `${name} must return measured bytes`);
      assert.ok(Number.isSafeInteger(sizeLimit), `${name} must have an approved cap`);
      const headroom = sizeLimit - size;
      t.diagnostic(`${name}: ${size} / ${sizeLimit} B Brotli (${headroom} B headroom)`);
      assert.ok(headroom >= 0, `${name} exceeds its cap by ${-headroom} B`);
    }
  });
}

test('each exported token and opt-in styling sheet has one size budget', async () => {
  const tokens = new URL('../../packages/tokens/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('package.json', tokens), 'utf8'));
  assert.equal(Object.hasOwn(manifest, 'size-limit'), false);

  const { default: limits } = await import(new URL('.size-limit.mjs', tokens).href);
  // A pattern export (spec 166 `./css/ki-*`) is every file it resolves to.
  const built = await readdir(new URL('dist/css/', tokens));
  const cssTargets = new Set(
    Object.values(manifest.exports)
      .map((entry) => entry.default ?? entry)
      .filter(
        (target) =>
          typeof target === 'string' && target.endsWith('.css') && !target.endsWith('-fonts.css'),
      ),
  );
  const exported = [...cssTargets].flatMap((target) => {
    if (!target.includes('*')) return [target];
    const [prefix, suffix] = target.slice('./dist/css/'.length).split('*');
    return built
      .filter((file) => file.startsWith(prefix) && file.endsWith(suffix))
      .map((file) => `./dist/css/${file}`);
  });
  const sheets = limits.filter(
    ({ path }) => typeof path === 'string' && !path.startsWith('size-limit/'),
  );
  assert.deepEqual(sheets.map(({ path }) => `./${path}`).sort(), exported.sort());
  // Spec 166's page budgets measure one bundle of the sheets a page loads.
  assert.deepEqual(
    limits
      .filter((entry) => !sheets.includes(entry))
      .map(({ path }) => path)
      .sort(),
    ['size-limit/button-page.css', 'size-limit/ten-component-page.css'],
  );
  for (const { limit } of limits) {
    assert.match(limit, /^[1-9]\d*(?:\.\d+)? (?:B|KB)$/u);
  }
});

test('composite budget entry invokes every member in one bundle so Stencil runtime is counted once', () => {
  assert.equal(
    renderCompositeEntry(
      { id: 'ki-alpha-beta', members: ['ki-alpha', 'ki-beta'] },
      '/workspace/packages/elements',
    ),
    [
      "import { defineCustomElement as define0 } from '/workspace/packages/elements/dist/components/ki-alpha.js';",
      "import { defineCustomElement as define1 } from '/workspace/packages/elements/dist/components/ki-beta.js';",
      '',
      'export function defineComposite(): void {',
      '  define0();',
      '  define1();',
      '}',
      '',
    ].join('\n'),
  );
});

test('size budget derivation fails closed on orphaned or partial groups', () => {
  assert.throws(
    () =>
      createSizeLimitConfig({
        components,
        groups: [{ id: 'ki-alpha-beta', members: ['ki-alpha'] }],
      }),
    /membership|group/iu,
  );
  assert.throws(
    () =>
      createSizeLimitConfig({
        components,
        groups: [{ id: 'orphan', members: ['ki-missing', 'ki-alpha'] }],
      }),
    /unknown.*ki-missing/iu,
  );
});

test('@spec:309-web-ssr-progressive-enhancement S15: Elements size checks built SSR without rebuilding the probe or packing', async () => {
  const elements = JSON.parse(
    await readFile(join(workspaceRoot, 'packages/elements/package.json')),
  );
  const size = elements.scripts.size;
  const runs = size.split(' && ').filter((command) => command.startsWith('node --test '));
  assert.equal(runs.length, 2);
  for (const command of runs) {
    assert.match(
      command,
      /--test-reporter=\.\.\/\.\.\/scripts\/lib\/required-node-browser-tests\.mjs/u,
    );
  }
  for (const file of [
    'ssr-built',
    'ssr-process',
    'ssr-route-budget',
    'ssr-equivalence',
    'ssr-managed-slots',
    'ssr-direction',
    'ssr-slot-styles',
    'ssr-action-focus',
  ]) {
    assert.ok(runs[0].includes(`scripts/${file}.test.mjs`), file);
  }
  assert.match(size, /node scripts\/ssr-size\.mjs/u);
  assert.match(
    runs[1],
    /--test-name-pattern 'existing release build\|paired client enforcement' scripts\/ssr-probe\.test\.mjs/u,
  );
  assert.doesNotMatch(size, /(?:ssr-\*|ssr-probe\.mjs|ssr-packed)/u);
});
