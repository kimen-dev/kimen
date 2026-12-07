// @spec:151-release-automation
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  frameworkVersions,
  GENERATIVE_CONSUMER,
  inspectTarball,
  probeGenerativeModules,
  probeWrapperConsumer,
  runGenerativeProbe,
  smokeCandidate,
  smokeGenerativeConsumer,
  verifyInstalledPackages,
  WRAPPER_CONSUMERS,
} from '../release/consumer-smoke.mjs';

const version = '1.2.3';

test('a candidate smoke reports GenUI and all wrapper failures in one run', async (t) => {
  const root = await temporaryDirectory(t, 'kimen-multiple-consumer-failures-');
  const archivePath = join(root, 'candidate.tar');
  const fixture = spawnSync('tar', ['-cf', archivePath, '-C', root, '.'], { encoding: 'utf8' });
  assert.equal(fixture.status, 0, fixture.stderr);
  await assert.rejects(
    smokeCandidate({
      archivePath,
      verify: async () => ({ manifest: { version, packages: [] } }),
    }),
    (error) => {
      assert.match(error.message, /GenUI: failed.*no tarball for @kimen\/elements/u);
      assert.match(error.message, /@kimen\/react: failed.*no tarball for @kimen\/react/u);
      assert.match(error.message, /@kimen\/vue: failed.*no tarball for @kimen\/vue/u);
      assert.match(error.message, /@kimen\/angular: failed.*no tarball for @kimen\/angular/u);
      return true;
    },
  );
});

async function temporaryDirectory(t, prefix) {
  const directory = await realpath(await mkdtemp(join(tmpdir(), prefix)));
  t.after(() => rm(directory, { force: true, recursive: true }));
  return directory;
}

// One tarball as npm packs it, from a manifest and an index module.
async function packTarball(t, manifest) {
  const directory = await temporaryDirectory(t, 'kimen-consumer-smoke-package-');
  await writeFile(join(directory, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  await writeFile(join(directory, 'index.js'), 'export {};\n');
  // npm writes its debug log into its cache while it packs; a cache inside
  // the packed folder races the packer ("did not encounter expected EOF")
  // and leaks the log into the tarball. Keep HOME and the cache outside it.
  const home = await temporaryDirectory(t, 'kimen-consumer-smoke-home-');
  const result = spawnSync('npm', ['pack', '--ignore-scripts', '--json'], {
    cwd: directory,
    encoding: 'utf8',
    env: {
      HOME: home,
      LC_ALL: 'C',
      PATH: process.env.PATH,
      npm_config_cache: join(home, '.npm-cache'),
      npm_config_offline: 'true',
    },
  });
  assert.equal(result.status, 0, result.stderr);
  const [{ filename, files }] = JSON.parse(result.stdout);
  assert.deepEqual(files.map(({ path }) => path).sort(), ['index.js', 'package.json']);
  return join(directory, filename);
}

const generativeManifest = (name, extra = {}) => ({
  name,
  version,
  type: 'module',
  ...(['@kimen/emitter', '@kimen/adapter-a2ui', '@kimen/adapter-mcp-apps'].includes(name)
    ? { dependencies: { '@kimen/catalog': version } }
    : {}),
  ...extra,
});

test('S7 a tarball that still carries a workspace range is refused before anything is installed', async (t) => {
  const tarballs = new Map();
  for (const name of GENERATIVE_CONSUMER) {
    const extra =
      name === '@kimen/emitter' ? { dependencies: { '@kimen/catalog': 'workspace:*' } } : {};
    tarballs.set(name, await packTarball(t, generativeManifest(name, extra)));
  }

  await assert.rejects(
    smokeGenerativeConsumer({ tarballs, version }),
    /@kimen\/emitter dependencies\.@kimen\/catalog still carries the workspace range workspace:\*/u,
  );
});

test('offline smoke seeds stock npm from the candidate and the installed pnpm dependency graph', async (t) => {
  const npmCache = await temporaryDirectory(t, 'kimen-consumer-smoke-cache-');
  const tarballs = new Map();
  for (const name of GENERATIVE_CONSUMER) {
    const extra =
      name === '@kimen/tokens' ? { dependencies: { '@csstools/css-tokenizer': '4.0.3' } } : {};
    tarballs.set(name, await packTarball(t, generativeManifest(name, extra)));
  }
  const toolDirectory = await temporaryDirectory(t, 'kimen-npm-pack-fault-');
  const npm = spawnSync('/bin/sh', ['-c', 'command -v npm'], { encoding: 'utf8' });
  assert.equal(npm.status, 0, npm.stderr);
  await symlink(npm.stdout.trim(), join(toolDirectory, 'real-npm'));
  await writeFile(
    join(toolDirectory, 'npm'),
    `#!/bin/sh\nif [ "$1" = pack ]; then printf '%s\\n' 'npm error Exit handler never called!' >&2; exit 1; fi\nexec "\${0%/*}/real-npm" "$@"\n`,
    { mode: 0o700 },
  );
  const originalPath = process.env.PATH;
  t.after(() => {
    process.env.PATH = originalPath;
  });
  process.env.PATH = `${toolDirectory}:${originalPath}`;
  // These tarballs deliberately have no smoke entry points. Reaching the
  // missing-module error proves the real npm installation ran first.
  await assert.rejects(
    smokeGenerativeConsumer({ tarballs, version, cache: { npmCache } }),
    /Cannot find package|Cannot find module/u,
  );
  const cached = spawnSync('npm', ['cache', 'ls', '--offline', '--cache', npmCache], {
    cwd: npmCache,
    encoding: 'utf8',
  });
  assert.equal(cached.status, 0, cached.stderr);
  for (const tarball of tarballs.values()) {
    assert.ok(cached.stdout.includes(`file:${tarball}`), cached.stdout);
  }
  assert.match(cached.stdout, /csstools-css-tokenizer-4\.0\.3\.tgz/u);
});

test('S7 a tarball is refused unless it is the named package at the candidate version with candidate Kimen dependencies', async (t) => {
  const accepted = await packTarball(t, generativeManifest('@kimen/emitter'));
  const { manifest, bytes } = await inspectTarball(accepted, { name: '@kimen/emitter', version });
  assert.deepEqual(manifest.dependencies, { '@kimen/catalog': version });
  assert.equal(JSON.parse(bytes.toString('utf8')).name, '@kimen/emitter');

  await assert.rejects(
    inspectTarball(accepted, { name: '@kimen/catalog', version }),
    /must be @kimen\/catalog@1\.2\.3; found @kimen\/emitter@1\.2\.3/u,
  );
  await assert.rejects(
    inspectTarball(accepted, { name: '@kimen/emitter', version: '1.2.4' }),
    /must be @kimen\/emitter@1\.2\.4/u,
  );
  for (const [field, dependencies, pattern] of [
    [
      'dependencies',
      { '@kimen/catalog': '^1.2.3' },
      /must be the candidate's 1\.2\.3; found \^1\.2\.3/u,
    ],
    ['peerDependencies', { '@kimen/nx-plugin': version }, /peerDependencies\.@kimen\/nx-plugin/u],
    ['optionalDependencies', { '@kimen/catalog': 'workspace:^' }, /workspace range workspace:\^/u],
  ]) {
    const tarball = await packTarball(
      t,
      generativeManifest('@kimen/emitter', { [field]: dependencies }),
    );
    await assert.rejects(inspectTarball(tarball, { name: '@kimen/emitter', version }), pattern);
  }
  await assert.rejects(
    inspectTarball(join(tmpdir(), 'kimen-missing-tarball.tgz'), {
      name: '@kimen/emitter',
      version,
    }),
    /cannot read package\/package\.json/u,
  );
});

async function installedConsumer(t, layout) {
  const root = await temporaryDirectory(t, 'kimen-consumer-smoke-installed-');
  const expected = new Map();
  for (const { path, name, packed = `{"name":"${name}"}\n`, installed = packed } of layout) {
    const directory = join(root, path);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'package.json'), installed);
    if (path === `node_modules/${name}`) expected.set(name, Buffer.from(packed));
  }
  return { root, expected };
}

test('S7 the installed consumer holds each Kimen package once, at the top level, from its tarball', async (t) => {
  const { root, expected } = await installedConsumer(t, [
    { path: 'node_modules/@kimen/catalog', name: '@kimen/catalog' },
    { path: 'node_modules/@kimen/emitter', name: '@kimen/emitter' },
    { path: 'node_modules/zod', name: 'zod' },
    { path: 'node_modules/zod/node_modules/@scope/helper', name: '@scope/helper' },
  ]);
  expected.delete('zod');

  assert.deepEqual(await verifyInstalledPackages(root, expected), [
    '@kimen/catalog',
    '@kimen/emitter',
  ]);
});

for (const [label, layout, pattern] of [
  [
    'a second, nested copy',
    [
      { path: 'node_modules/@kimen/catalog', name: '@kimen/catalog' },
      { path: 'node_modules/@kimen/emitter', name: '@kimen/emitter' },
      { path: 'node_modules/@kimen/emitter/node_modules/@kimen/catalog', name: '@kimen/catalog' },
    ],
    /@kimen\/catalog was installed again below the top level/u,
  ],
  [
    'a Kimen package the consumer did not ask for',
    [
      { path: 'node_modules/@kimen/catalog', name: '@kimen/catalog' },
      { path: 'node_modules/@kimen/emitter', name: '@kimen/emitter' },
      { path: 'node_modules/zod/node_modules/@kimen/elements', name: '@kimen/elements' },
    ],
    /@kimen\/elements was installed but is not part of this consumer/u,
  ],
  [
    'a manifest other than its tarball',
    [
      { path: 'node_modules/@kimen/catalog', name: '@kimen/catalog' },
      {
        path: 'node_modules/@kimen/emitter',
        name: '@kimen/emitter',
        installed: '{"name":"@kimen/emitter","version":"from-the-registry"}\n',
      },
    ],
    /@kimen\/emitter does not carry the manifest of its tarball/u,
  ],
]) {
  test(`S7 the installed consumer is refused with ${label}`, async (t) => {
    const { root, expected } = await installedConsumer(t, layout);
    await assert.rejects(verifyInstalledPackages(root, expected), pattern);
  });
}

test('S7 the installed consumer is refused when a package is missing or linked from elsewhere', async (t) => {
  const { root, expected } = await installedConsumer(t, [
    { path: 'node_modules/@kimen/catalog', name: '@kimen/catalog' },
  ]);
  expected.set('@kimen/emitter', Buffer.from('{}\n'));
  await assert.rejects(
    verifyInstalledPackages(root, expected),
    /@kimen\/emitter must be installed exactly once; found 0/u,
  );

  const workspace = await temporaryDirectory(t, 'kimen-consumer-smoke-workspace-');
  await writeFile(join(workspace, 'package.json'), '{}\n');
  await symlink(workspace, join(root, 'node_modules/@kimen/emitter'));
  await assert.rejects(
    verifyInstalledPackages(root, expected),
    /@kimen\/emitter is a link, not the installed tarball/u,
  );
});

// Module doubles that answer the probe the way the real packages do.
function generativeModules(overrides = {}) {
  const catalogData = { elementsVersion: version };
  return {
    catalog: {
      catalogData,
      validateUiSpec: (spec) => ({ ok: spec.root.component === 'ki-button', issues: [] }),
    },
    emitter: {
      catalogPrompt: (catalog) => ({
        ok: catalog?.elementsVersion === version,
        artifact: 'Use <ki-button>.',
      }),
      uiSpecJsonSchema: () => ({ ok: true, artifact: { type: 'object' } }),
    },
    a2ui: {
      createA2uiAdapter: () => ({
        apply: () => ({ ok: false, diagnostics: [{ rule: 'unsupported-version' }] }),
      }),
    },
    mcpApps: {
      KIMEN_APP_INFO: { name: 'kimen-surface', version },
      createKimenSurfaceResource: (name) => ({
        uri: `ui://kimen/${name}`,
        text: '<!doctype html>\n<html></html>',
      }),
    },
    resolved: {
      '@kimen/elements': 'file:///consumer/node_modules/@kimen/elements/dist/index.js',
      '@kimen/tokens/css': 'file:///consumer/node_modules/@kimen/tokens/dist/css/tokens.css',
    },
    ...overrides,
  };
}

test('S7 the probe makes one call per generative package and reports what it checked', () => {
  assert.deepEqual(probeGenerativeModules(generativeModules(), version).checked, [
    '@kimen/catalog validateUiSpec',
    '@kimen/emitter catalogPrompt',
    '@kimen/emitter uiSpecJsonSchema',
    '@kimen/adapter-a2ui createA2uiAdapter',
    '@kimen/adapter-mcp-apps createKimenSurfaceResource',
    '@kimen/elements resolves',
    '@kimen/tokens/css resolves',
  ]);
});

for (const [label, overrides, pattern] of [
  [
    'the catalog rejects the one-node spec',
    {
      catalog: {
        ...generativeModules().catalog,
        validateUiSpec: () => ({ ok: false, issues: ['x'] }),
      },
    },
    /@kimen\/catalog rejected a one-node spec: \["x"\]/u,
  ],
  [
    'the catalog describes other elements',
    { catalog: { ...generativeModules().catalog, catalogData: { elementsVersion: '0.0.0' } } },
    /@kimen\/catalog must describe @kimen\/elements 1\.2\.3/u,
  ],
  [
    'the prompt does not describe the catalog',
    {
      emitter: {
        ...generativeModules().emitter,
        catalogPrompt: () => ({ ok: true, artifact: 'nothing' }),
      },
    },
    /catalogPrompt did not describe the installed catalog/u,
  ],
  [
    'the schema is not an object schema',
    {
      emitter: {
        ...generativeModules().emitter,
        uiSpecJsonSchema: () => ({ ok: true, artifact: { type: 'array' } }),
      },
    },
    /uiSpecJsonSchema did not derive an object schema/u,
  ],
  [
    'the A2UI adapter accepts an unsupported version',
    { a2ui: { createA2uiAdapter: () => ({ apply: () => ({ ok: true, diagnostics: [] }) }) } },
    /did not refuse an unsupported protocol version/u,
  ],
  [
    'the MCP Apps resource is not a ui:// document',
    {
      mcpApps: {
        ...generativeModules().mcpApps,
        createKimenSurfaceResource: () => ({ uri: 'https://example.invalid', text: '' }),
      },
    },
    /did not create its ui:\/\/ surface resource/u,
  ],
  [
    'the MCP Apps surface announces another version',
    {
      mcpApps: {
        ...generativeModules().mcpApps,
        KIMEN_APP_INFO: { name: 'kimen-surface', version: '0.0.0' },
      },
    },
    /surface must announce 1\.2\.3/u,
  ],
  [
    'elements resolve outside the consumer',
    {
      resolved: {
        '@kimen/elements': 'file:///workspace/packages/elements/dist/index.js',
      },
    },
    /@kimen\/elements must resolve inside the consumer's node_modules/u,
  ],
]) {
  test(`S7 the probe fails when ${label}`, () => {
    assert.throws(() => probeGenerativeModules(generativeModules(overrides), version), pattern);
  });
}

// The driver imports every package from the consumer's own node_modules; an
// offline consumer of stub packages proves the specifiers it names.
test('S7 the driver imports the packages from the consumer and runs the probe there', async (t) => {
  const root = await temporaryDirectory(t, 'kimen-consumer-smoke-driver-');
  const stub = async (name, source, exports = { '.': './index.js' }) => {
    const directory = join(root, 'node_modules', name);
    await mkdir(directory, { recursive: true });
    await writeFile(
      join(directory, 'package.json'),
      JSON.stringify({ name, type: 'module', exports }),
    );
    await writeFile(join(directory, 'index.js'), source);
  };
  await writeFile(join(root, 'package.json'), '{"private":true,"type":"module"}\n');
  await stub(
    '@kimen/catalog',
    `export const catalogData = { elementsVersion: '${version}' };
export const validateUiSpec = () => ({ ok: true, issues: [] });
export const sceneCatalog = { process: {} };
export const validateSceneSpec = () => ({ ok: true, errors: [] });`,
    { '.': './index.js', './animation': './index.js' },
  );
  await stub(
    '@kimen/emitter',
    `export const catalogPrompt = () => ({ ok: true, artifact: 'ki-button' });
export const uiSpecJsonSchema = () => ({ ok: true, artifact: { type: 'object' } });`,
  );
  await stub(
    '@kimen/adapter-a2ui',
    `export const createA2uiAdapter = () => ({ apply: () => ({ ok: false, diagnostics: [{ rule: 'unsupported-version' }] }) });`,
  );
  await stub(
    '@kimen/adapter-mcp-apps',
    `export const KIMEN_APP_INFO = { version: '${version}' };
export const createKimenSurfaceResource = (name) => ({ uri: 'ui://kimen/' + name, text: '<!doctype html>' });`,
  );
  await stub('@kimen/elements', 'export {};');
  await stub(
    '@kimen/animation',
    'export class Stage {} export const observeRoot = () => {}; export const defineCustomElement = () => {};',
    {
      '.': './index.js',
      './loader': './index.js',
      './ki-scene-process': './index.js',
    },
  );
  await stub('@kimen/tokens', '', { './css': './tokens.css' });

  const report = await runGenerativeProbe(root, version);
  assert.equal(report.checked.length, 11);
  assert.equal(
    await readFile(join(root, 'probe.mjs'), 'utf8').then((text) => text.includes('@kimen/catalog')),
    true,
  );
  await assert.rejects(
    runGenerativeProbe(root, '9.9.9'),
    /must describe @kimen\/elements 9\.9\.9/u,
  );
});

test('S7 each wrapper consumer installs its framework at the wrapper development versions', async () => {
  assert.deepEqual(
    WRAPPER_CONSUMERS.map(({ name }) => name),
    ['@kimen/react', '@kimen/vue', '@kimen/angular', '@kimen/react-native'],
  );
  for (const consumer of WRAPPER_CONSUMERS) {
    const manifest = JSON.parse(
      await readFile(
        new URL(
          `../../packages/${consumer.name.slice('@kimen/'.length)}/package.json`,
          import.meta.url,
        ),
        'utf8',
      ),
    );
    assert.deepEqual(
      await frameworkVersions(consumer),
      consumer.frameworks.map((framework) => `${framework}@${manifest.devDependencies[framework]}`),
    );
  }
  // vue-router is an optional peer of @kimen/vue: its consumer does without.
  const vue = WRAPPER_CONSUMERS.find(({ name }) => name === '@kimen/vue');
  assert.deepEqual(vue.frameworks, ['vue']);
  assert.deepEqual(vue.absent, ['vue-router']);
  // @kimen/react ships its output target's runtime instead of depending on it.
  const react = WRAPPER_CONSUMERS.find(({ name }) => name === '@kimen/react');
  assert.deepEqual(react.absent, ['@stencil/react-output-target', 'ts-morph']);
  // @kimen/react-native stands alone, and Metro compiles React Native.
  const native = WRAPPER_CONSUMERS.find(({ name }) => name === '@kimen/react-native');
  assert.deepEqual(native.siblings, []);
  assert.deepEqual(native.external, ['react-native', 'react-native-svg']);
});

// Offline: stub packages, the real workspace compiler, bundler and Node.
test('S7 a wrapper consumer type-checks, bundles and imports the installed wrapper, and fails on a wrong prop', async (t) => {
  const root = await temporaryDirectory(t, 'kimen-consumer-smoke-wrapper-');
  const stub = async (name, files, exports) => {
    const directory = join(root, 'node_modules', name);
    await mkdir(directory, { recursive: true });
    await writeFile(
      join(directory, 'package.json'),
      JSON.stringify({ name, type: 'module', exports }),
    );
    for (const [file, text] of Object.entries(files)) await writeFile(join(directory, file), text);
  };
  await writeFile(join(root, 'package.json'), '{"private":true,"type":"module"}\n');
  await stub(
    '@kimen/react',
    {
      'index.js':
        "import { tag } from '@kimen/elements/tag.js';\nexport const KiButton = { tag, tone: 'danger' };\n",
      'index.d.ts': "export declare const KiButton: { tone: 'danger' | 'neutral' };\n",
    },
    { '.': { types: './index.d.ts', import: './index.js' } },
  );
  await stub(
    '@kimen/elements',
    { 'tag.js': "export const tag = 'ki-button';\n" },
    { './tag.js': './tag.js' },
  );
  const consumer = {
    name: '@kimen/react',
    entry: 'consumer.ts',
    absent: ['vue-router'],
    nodeImport: true,
    source: `import { KiButton } from '@kimen/react';
export const tone: 'danger' | 'neutral' = KiButton.tone;
// @ts-expect-error a tone is not a number
export const wrong: number = KiButton.tone;
`,
  };

  const report = await probeWrapperConsumer(root, consumer);
  assert.equal(report.typecheck, 'passed');
  assert.equal(report.bundle.inputs, 3);
  assert.equal(report.nodeImport, true);

  await assert.rejects(
    probeWrapperConsumer(root, {
      ...consumer,
      source:
        "import { KiButton } from '@kimen/react';\n// @ts-expect-error\nexport const tone: string = KiButton.tone;\n",
    }),
    /Unused '@ts-expect-error' directive/u,
  );
  await stub('vue-router', { 'index.js': '' }, { '.': './index.js' });
  await assert.rejects(
    probeWrapperConsumer(root, consumer),
    /the @kimen\/react consumer must not install vue-router/u,
  );
});
