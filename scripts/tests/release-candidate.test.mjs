// @spec:018-project-integrity-hardening#S7
// @spec:151-release-automation
// The release workflow appears here only as the trusted publisher npm binds,
// a fixture value; no test reads it, so a workflow-only change skips this file
// (scripts/run-infra-tests.mjs --workflows).
// @workflows: data only
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import {
  access,
  appendFile,
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { gzipSync, gunzipSync } from 'node:zlib';

import { canonicalJson } from '../lib/canonical-json.mjs';
import { packageContentRules } from '../lib/package-contents.mjs';
import { releasePackages } from '../release/release-plan.mjs';
import { builtManifest, embeddedSourceMap, writeBuiltPackage } from './fixtures/built-package.mjs';
import { candidateArchive, packageRecord as packedRecord } from './fixtures/candidate-archive.mjs';
import { mcpFixtureFields, writeMcpFixtureFiles } from './fixtures/mcp-package.mjs';

const subjectUrl = new URL('../release/build-candidate.mjs', import.meta.url);
const version = '1.2.3';
const releaseTag = `v${version}`;
const artifactId = 73_311;
const candidateSha256 = 'a'.repeat(64);
const mcpName = '@kimen/mcp-server';
const mcpBin = 'dist/kimen-mcp.mjs';
// The candidate publishes the release set in its canonical order.
const packageNames = [...releasePackages.keys()];
const directoryOf = (name) => releasePackages.get(name).split('/')[1];
const fileOf = (name) => `${name.slice(1).replace('/', '-')}-${version}.tgz`;
const integrityOf = (name) =>
  `sha512-${Buffer.alloc(64, packageNames.indexOf(name) + 1).toString('base64')}`;
const elementsIntegrity = integrityOf('@kimen/elements');
const tokensIntegrity = integrityOf('@kimen/tokens');
const repositoryUrl = 'git+https://github.com/kimen-dev/kimen.git';
// The runtime fields of each fixture package mirror the repository: the
// catalog needs zod from the registry, its dependents need the catalog from
// the same release, and the framework wrappers need elements.
const catalogDependent = {
  dependencies: { '@kimen/catalog': 'workspace:*' },
  devDependencies: { '@kimen/elements': 'workspace:*', vitest: '5.1.0' },
};
const elementsDependent = {
  dependencies: { '@kimen/elements': 'workspace:*' },
  devDependencies: { vitest: '5.1.0' },
};
const fixtureDependencies = {
  '@kimen/elements': { devDependencies: { '@kimen/tokens': 'workspace:*' } },
  '@kimen/catalog': { dependencies: { zod: '4.6.7' } },
  '@kimen/emitter': catalogDependent,
  '@kimen/adapter-a2ui': catalogDependent,
  '@kimen/adapter-mcp-apps': catalogDependent,
  '@kimen/react': elementsDependent,
  '@kimen/vue': elementsDependent,
  '@kimen/angular': { ...elementsDependent, peerDependencies: { '@angular/core': '^22.0.0' } },
};
// Packed from the directory its build writes, with its own manifest.
const angularName = '@kimen/angular';

async function loadSubject() {
  let subject;
  try {
    subject = await import(subjectUrl.href);
  } catch (error) {
    if (error?.code === 'ERR_MODULE_NOT_FOUND') {
      assert.fail('T035 RED: scripts/release/build-candidate.mjs is not implemented');
    }
    throw error;
  }

  assert.equal(typeof subject.buildCandidate, 'function', 'buildCandidate export is required');
  assert.equal(typeof subject.verifyCandidate, 'function', 'verifyCandidate export is required');
  assert.equal(
    typeof subject.validateCandidateManifest,
    'function',
    'validateCandidateManifest export is required',
  );
  assert.equal(
    typeof subject.evaluatePublication,
    'function',
    'evaluatePublication export is required',
  );
  return subject;
}

function run(command, arguments_, cwd) {
  const result = spawnSync(command, arguments_, {
    cwd,
    encoding: 'utf8',
    env: {
      HOME: process.env.HOME,
      LC_ALL: 'C',
      PATH: process.env.PATH,
    },
  });
  assert.equal(
    result.status,
    0,
    `${command} ${arguments_.join(' ')} failed\n${result.stdout}\n${result.stderr}`,
  );
  return result.stdout.trim();
}

function repositoryMetadata(directory, overrides = {}) {
  return {
    type: 'git',
    url: repositoryUrl,
    directory: `packages/${directory}`,
    ...overrides,
  };
}

function packageFixture(name, directory, options) {
  const fixture = {
    directory,
    manifest: {
      name,
      version: options.version,
      private: options.privatePackages,
      type: 'module',
      license: 'Apache-2.0',
      repository: repositoryMetadata(directory, options.repositoryOverrides?.[name]),
      files: ['dist', 'NOTICE'],
      // The entry point a consumer imports, so every packed file is reachable.
      exports: { '.': './dist/index.js' },
      ...fixtureDependencies[name],
      ...options.manifestOverrides?.[name],
      ...(name === mcpName
        ? {
            ...mcpFixtureFields,
            ...options.mcpManifest,
          }
        : {}),
      ...(options.scripts?.[name] === undefined ? {} : { scripts: options.scripts[name] }),
    },
    legalFiles: { ...defaultLegalFiles, ...options.legalFiles?.[name] },
    builtOverrides: options.builtOverrides?.[name],
  };
  // ng-packagr packs what it writes; the Angular source lists no files.
  if (name === angularName) delete fixture.manifest.files;
  return fixture;
}

// A published package carries its licence and its notices. `null` leaves the
// file out of the fixture, an empty string writes an empty one.
const defaultLegalFiles = {
  LICENSE: 'Apache License, Version 2.0 (fixture)\n',
  NOTICE: 'Kimen fixture notices\n',
};

// Every published module ships with a map that embeds its source.
const mappedModule = (code, file) => `${code}\n//# sourceMappingURL=${file}.map\n`;

async function writePackage(root, fixture) {
  const directory = join(root, 'packages', fixture.directory);
  await mkdir(join(directory, 'dist'), { recursive: true });
  await Promise.all([
    writeFile(join(directory, 'package.json'), canonicalJson(fixture.manifest)),
    // ng-packagr writes the Angular package's dist itself (writeBuiltPackage).
    ...(fixture.manifest.name === angularName
      ? []
      : [
          writeFile(
            join(directory, 'dist', 'index.js'),
            mappedModule(`export const packageName = '${fixture.manifest.name}';`, 'index.js'),
          ),
          writeFile(join(directory, 'dist', 'index.js.map'), embeddedSourceMap('index.js')),
        ]),
    writeFile(join(directory, 'README.md'), `# ${fixture.manifest.name}\n`),
    ...Object.entries(fixture.legalFiles ?? defaultLegalFiles)
      .filter(([, contents]) => contents !== null)
      .map(([name, contents]) => writeFile(join(directory, name), contents)),
  ]);
  if (fixture.manifest.name === mcpName) {
    await writeMcpFixtureFiles(directory, fixture.manifest.version);
  }
  if (fixture.manifest.name === angularName && fixture.builtOverrides !== null) {
    await writeBuiltPackage(directory, fixture.manifest, fixture.builtOverrides);
  }
  return directory;
}

async function createRepositoryFixture(t, overrides = {}) {
  const options = {
    version,
    privatePackages: false,
    tag: releaseTag,
    candidateOutsideMain: false,
    legalFiles: {},
    repositoryOverrides: {},
    scripts: {},
    extraPackages: [],
    ...overrides,
  };
  const root = await mkdtemp(join(tmpdir(), 'kimen-release-candidate-repo-'));
  t.after(() => rm(root, { force: true, recursive: true }));

  const fixtures = [
    ...packageNames.map((name) => packageFixture(name, directoryOf(name), options)),
    ...options.extraPackages.map(({ name, directory, manifest = {} }) => ({
      directory,
      manifest: {
        name,
        version: options.version,
        private: options.privatePackages,
        type: 'module',
        license: 'Apache-2.0',
        repository: repositoryMetadata(directory),
        files: ['dist'],
        ...manifest,
      },
    })),
  ];
  const packageDirectories = await Promise.all(
    fixtures.map((fixture) => writePackage(root, fixture)),
  );
  await writeFile(join(root, 'README.md'), '# release fixture\n');

  run('git', ['init', '-b', 'main'], root);
  // No background repack racing the fixture's removal (ENOTEMPTY).
  run('git', ['config', 'maintenance.auto', 'false'], root);
  run('git', ['config', 'user.name', 'Kimen fixture'], root);
  run('git', ['config', 'user.email', 'fixture@kimen.invalid'], root);
  run('git', ['add', '.'], root);
  run('git', ['commit', '-m', 'fixture: release candidate'], root);

  if (options.candidateOutsideMain) {
    run('git', ['switch', '-c', 'candidate-outside-main'], root);
    await writeFile(join(root, 'candidate-only.txt'), 'not reachable from protected main\n');
    run('git', ['add', 'candidate-only.txt'], root);
    run('git', ['commit', '-m', 'fixture: unreachable candidate'], root);
  }
  if (options.tag !== null) {
    run('git', ['tag', options.tag], root);
  }

  return {
    root,
    sourceSha: run('git', ['rev-parse', 'HEAD'], root),
    packageDirectories,
    packages: Object.fromEntries(
      fixtures.map((fixture, index) => [fixture.manifest.name, packageDirectories[index]]),
    ),
  };
}

async function buildFixture(t, fixture, overrides = {}) {
  const outputDirectory = await mkdtemp(join(tmpdir(), 'kimen-release-candidate-output-'));
  t.after(() => rm(outputDirectory, { force: true, recursive: true }));
  const { buildCandidate } = await loadSubject();
  return buildCandidate({
    mode: 'release',
    repositoryRoot: fixture.root,
    outputDirectory,
    sourceSha: fixture.sourceSha,
    tag: releaseTag,
    protectedMainRef: 'refs/heads/main',
    packageDirectories: fixture.packageDirectories,
    ...overrides,
  });
}

function hash(algorithm, bytes, encoding = 'hex') {
  return createHash(algorithm).update(bytes).digest(encoding);
}

async function extractCandidate(t, archivePath) {
  const directory = await mkdtemp(join(tmpdir(), 'kimen-release-candidate-extract-'));
  t.after(() => rm(directory, { force: true, recursive: true }));
  const listing = run('tar', ['-tf', archivePath], directory).split('\n');
  run('tar', ['-xf', archivePath, '-C', directory], directory);
  return { directory, listing };
}

function packageRecord(name, file, integrity) {
  return {
    name,
    file,
    sha256: name === '@kimen/elements' ? 'b'.repeat(64) : 'c'.repeat(64),
    integrity,
    size: name === '@kimen/elements' ? 1_337 : 733,
  };
}

function aCandidateManifest(overrides = {}) {
  return {
    schemaVersion: 1,
    mode: 'release',
    sourceSha: '1'.repeat(40),
    tag: releaseTag,
    version,
    packages: packageNames.map((name) => packageRecord(name, fileOf(name), integrityOf(name))),
    ...overrides,
  };
}

const releaseTrustedPublisher = {
  configured: true,
  workflow: '.github/workflows/release.yml',
  environment: 'npm',
};

function successfulEvidence(overrides = {}) {
  return {
    status: 'success',
    artifactId,
    candidateSha256,
    ...overrides,
  };
}

function publicationInput(overrides = {}) {
  const manifest = overrides.manifest ?? aCandidateManifest();
  return {
    candidate: { manifest, candidateSha256 },
    artifactId,
    verificationEvidence: successfulEvidence({ oidc: false }),
    browserEvidence: {
      chromium: successfulEvidence(),
      firefox: successfulEvidence(),
      webkit: successfulEvidence(),
    },
    npmVersion: '11.5.1',
    registry: Object.fromEntries(
      packageNames.map((name) => [name, { exists: true, versions: {} }]),
    ),
    trustedPublishers: Object.fromEntries(
      packageNames.map((name) => [name, { ...releaseTrustedPublisher }]),
    ),
    authority: {
      kind: 'oidc',
      workflow: '.github/workflows/release.yml',
      environment: 'npm',
    },
    environment: {},
    ...overrides,
  };
}

async function evaluate(input) {
  const { evaluatePublication } = await loadSubject();
  return evaluatePublication(input);
}

test('S7 accepts the canonical release-candidate-v1 manifest', async () => {
  const { validateCandidateManifest } = await loadSubject();

  assert.deepEqual(validateCandidateManifest(aCandidateManifest()), aCandidateManifest());
});

test('S7 rejects a candidate missing @kimen/tokens', async () => {
  const { validateCandidateManifest } = await loadSubject();
  const missingTokens = aCandidateManifest({
    packages: aCandidateManifest().packages.filter(({ name }) => name !== '@kimen/tokens'),
  });

  assert.throws(
    () => validateCandidateManifest(missingTokens),
    /exact.*(?:elements.*tokens|package set)|missing.*tokens/i,
  );
});

test('S7 rejects a candidate missing the MCP server or placing it out of canonical order', async () => {
  const { validateCandidateManifest } = await loadSubject();
  const [elements, tokens, mcp, ...generative] = aCandidateManifest().packages;
  assert.throws(
    () =>
      validateCandidateManifest(
        aCandidateManifest({ packages: [elements, tokens, ...generative] }),
      ),
    /exact.*package set/i,
  );
  assert.throws(
    () =>
      validateCandidateManifest(
        aCandidateManifest({ packages: [elements, mcp, tokens, ...generative] }),
      ),
    /canonical order/i,
  );
});

test('S7 rejects a candidate missing a generative package or publishing a dependent before the catalog', async () => {
  const { validateCandidateManifest } = await loadSubject();
  const packages = aCandidateManifest().packages;
  const catalog = packages.findIndex(({ name }) => name === '@kimen/catalog');
  assert.throws(
    () =>
      validateCandidateManifest(aCandidateManifest({ packages: packages.toSpliced(catalog, 1) })),
    /exact.*package set|canonical order/i,
  );
  const swapped = packages.toSpliced(catalog, 2, packages[catalog + 1], packages[catalog]);
  assert.throws(
    () => validateCandidateManifest(aCandidateManifest({ packages: swapped })),
    /canonical order/i,
  );
});

test('S7 rejects a workspace package outside the publication set', async () => {
  const { validateCandidateManifest } = await loadSubject();
  const withTooling = aCandidateManifest({
    packages: [
      ...aCandidateManifest().packages,
      packageRecord('@kimen/nx-plugin', `kimen-nx-plugin-${version}.tgz`, tokensIntegrity),
    ],
  });

  assert.throws(
    () => validateCandidateManifest(withTooling),
    /nx-plugin|unexpected.*package|exact.*package set/i,
  );
});

test('S7 rejects the unscoped placeholder package', async () => {
  const { validateCandidateManifest } = await loadSubject();
  const withPlaceholder = aCandidateManifest({
    packages: [
      ...aCandidateManifest().packages,
      packageRecord('kimen', `kimen-${version}.tgz`, tokensIntegrity),
    ],
  });

  assert.throws(
    () => validateCandidateManifest(withPlaceholder),
    /kimen|unscoped|unexpected.*package|exact.*package set/i,
  );
});

test('S7 rejects a non-SHA-256 package digest', async () => {
  const { validateCandidateManifest } = await loadSubject();
  const packages = aCandidateManifest().packages.map((record) => ({ ...record }));
  packages[0].sha256 = 'not-a-digest';

  assert.throws(
    () => validateCandidateManifest(aCandidateManifest({ packages })),
    /sha-?256|digest/i,
  );
});

test('S7 rejects a package integrity that is not SHA-512 SRI', async () => {
  const { validateCandidateManifest } = await loadSubject();
  const packages = aCandidateManifest().packages.map((record) => ({ ...record }));
  packages[0].integrity = `sha256-${Buffer.alloc(32, 1).toString('base64')}`;

  assert.throws(
    () => validateCandidateManifest(aCandidateManifest({ packages })),
    /sha-?512|sri|integrity/i,
  );
});

test('S7 dry-run accepts private packages, preserves versions and emits a null tag', async (t) => {
  const fixture = await createRepositoryFixture(t, {
    version: '0.0.0',
    privatePackages: true,
    tag: null,
  });
  const result = await buildFixture(t, fixture, {
    mode: 'dry-run',
    tag: null,
  });

  assert.equal(result.manifest.mode, 'dry-run');
  assert.equal(result.manifest.tag, null);
  assert.equal(result.manifest.version, '0.0.0');
  assert.deepEqual(
    result.manifest.packages.map(({ name }) => name),
    packageNames,
  );
});

test('S7 the verifier CLI accepts a real candidate with no workspace dependencies', async (t) => {
  const fixture = await createRepositoryFixture(t, { tag: null });
  const candidate = await buildFixture(t, fixture, { mode: 'dry-run', tag: null });
  const checkout = await mkdtemp(join(tmpdir(), 'kimen-verify-only-'));
  t.after(() => rm(checkout, { recursive: true, force: true }));
  const animation = join(checkout, 'packages/animation');
  await Promise.all([
    mkdir(join(animation, 'scripts'), { recursive: true }),
    mkdir(join(animation, 'src'), { recursive: true }),
  ]);
  await Promise.all([
    cp(new URL('../release/', import.meta.url), join(checkout, 'scripts/release'), {
      recursive: true,
    }),
    cp(new URL('../lib/', import.meta.url), join(checkout, 'scripts/lib'), {
      recursive: true,
    }),
    copyFile(
      new URL('../../packages/animation/scripts/scene-budgets.mjs', import.meta.url),
      join(animation, 'scripts/scene-budgets.mjs'),
    ),
    cp(
      new URL('../../packages/animation/src/components/', import.meta.url),
      join(animation, 'src/components'),
      { recursive: true },
    ),
    copyFile(candidate.archivePath, join(checkout, 'candidate.tar')),
  ]);
  const result = spawnSync(
    process.execPath,
    [
      'scripts/release/candidate-cli.mjs',
      'verify',
      '--archive',
      'candidate.tar',
      '--sha256',
      candidate.candidateSha256,
    ],
    { cwd: checkout, encoding: 'utf8', env: { PATH: checkout } },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).candidateSha256, candidate.candidateSha256);
});

test('S7 dry-run never mutates package versions, refs or the source worktree', async (t) => {
  const fixture = await createRepositoryFixture(t, {
    version: '0.0.0',
    privatePackages: true,
    tag: null,
  });
  const elementsManifestPath = join(fixture.packages['@kimen/elements'], 'package.json');
  const tokensManifestPath = join(fixture.packages['@kimen/tokens'], 'package.json');
  const before = {
    elements: await readFile(elementsManifestPath, 'utf8'),
    tokens: await readFile(tokensManifestPath, 'utf8'),
    head: run('git', ['rev-parse', 'HEAD'], fixture.root),
    tags: run('git', ['tag', '--list'], fixture.root),
    status: run('git', ['status', '--porcelain=v1', '--untracked-files=all'], fixture.root),
  };

  await buildFixture(t, fixture, { mode: 'dry-run', tag: null });

  assert.deepEqual(
    {
      elements: await readFile(elementsManifestPath, 'utf8'),
      tokens: await readFile(tokensManifestPath, 'utf8'),
      head: run('git', ['rev-parse', 'HEAD'], fixture.root),
      tags: run('git', ['tag', '--list'], fixture.root),
      status: run('git', ['status', '--porcelain=v1', '--untracked-files=all'], fixture.root),
    },
    before,
  );
});

test('S7 dry-run rejects a release tag instead of advancing release state', async (t) => {
  const fixture = await createRepositoryFixture(t, {
    privatePackages: true,
    tag: null,
  });

  await assert.rejects(
    buildFixture(t, fixture, { mode: 'dry-run', tag: releaseTag }),
    /dry-run.*tag.*null|tag.*dry-run/i,
  );
});

test('S7 release binds source SHA, tag and every package version', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const result = await buildFixture(t, fixture);

  assert.equal(result.manifest.mode, 'release');
  assert.equal(result.manifest.sourceSha, fixture.sourceSha);
  assert.equal(result.manifest.tag, releaseTag);
  assert.equal(result.manifest.version, version);
  assert.deepEqual(
    result.manifest.packages.map(({ name }) => name),
    packageNames,
  );
});

test('S7 release rejects a missing tag', async (t) => {
  const fixture = await createRepositoryFixture(t, { tag: null });

  await assert.rejects(buildFixture(t, fixture, { tag: null }), /release.*tag|required.*tag/i);
});

test('S7 release rejects a tag that does not match package versions', async (t) => {
  const fixture = await createRepositoryFixture(t, { tag: 'v1.2.4' });

  await assert.rejects(
    buildFixture(t, fixture, { tag: 'v1.2.4' }),
    /tag.*version|version.*tag|1\.2\.4.*1\.2\.3/i,
  );
});

test('S7 release rejects a tagged source outside protected main', async (t) => {
  const fixture = await createRepositoryFixture(t, { candidateOutsideMain: true });

  await assert.rejects(buildFixture(t, fixture), /protected.*main|reachable.*main|source.*main/i);
});

test('S7 release rejects private packages', async (t) => {
  const fixture = await createRepositoryFixture(t, { privatePackages: true });

  await assert.rejects(buildFixture(t, fixture), /private.*(?:elements|tokens|release)/i);
});

test('S7 release requires exact npm repository metadata', async (t) => {
  const fixture = await createRepositoryFixture(t, {
    repositoryOverrides: {
      '@kimen/elements': { url: 'git+https://example.invalid/not-kimen.git' },
    },
  });

  await assert.rejects(buildFixture(t, fixture), /repository.*(?:metadata|url)|example\.invalid/i);
});

test('S7 candidate archive is canonical and records exact SHA-256, SHA-512 SRI and sizes', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const result = await buildFixture(t, fixture);
  const extracted = await extractCandidate(t, result.archivePath);
  const expectedFiles = ['SHA256SUMS', ...packageNames.map(fileOf).sort(), 'manifest.json'];
  const manifestBytes = await readFile(join(extracted.directory, 'manifest.json'));
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  const packageFacts = await Promise.all(
    manifest.packages.map(async ({ file, name }) => {
      const bytes = await readFile(join(extracted.directory, file));
      return {
        name,
        file,
        sha256: hash('sha256', bytes),
        integrity: `sha512-${hash('sha512', bytes, 'base64')}`,
        size: (await stat(join(extracted.directory, file))).size,
      };
    }),
  );
  const sumFiles = ['manifest.json', ...manifest.packages.map(({ file }) => file)].sort();
  const expectedSums = `${(
    await Promise.all(
      sumFiles.map(
        async (file) =>
          `${hash('sha256', await readFile(join(extracted.directory, file)))}  ${file}`,
      ),
    )
  ).join('\n')}\n`;

  assert.deepEqual(extracted.listing, expectedFiles);
  assert.equal(manifestBytes.toString('utf8'), canonicalJson(manifest));
  assert.deepEqual(manifest.packages, packageFacts);
  assert.equal(await readFile(join(extracted.directory, 'SHA256SUMS'), 'utf8'), expectedSums);
  assert.equal(result.candidateSha256, hash('sha256', await readFile(result.archivePath)));
});

test('S7 rebuilding unchanged package bytes yields the same canonical candidate digest', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const first = await buildFixture(t, fixture);
  const second = await buildFixture(t, fixture);

  assert.equal(second.candidateSha256, first.candidateSha256);
  assert.deepEqual(await readFile(second.archivePath), await readFile(first.archivePath));
});

for (const [file, contents, state] of [
  ['LICENSE', null, 'without'],
  ['NOTICE', null, 'without'],
  ['LICENSE', '', 'with an empty'],
  ['NOTICE', '', 'with an empty'],
]) {
  test(`S7 refuses to build a candidate from a package that would ship ${state} ${file}`, async (t) => {
    const fixture = await createRepositoryFixture(t, {
      legalFiles: { '@kimen/tokens': { [file]: contents } },
    });

    await assert.rejects(buildFixture(t, fixture), (error) => {
      assert.match(error.message, /@kimen\/tokens tarball/u);
      assert.ok(error.message.includes(`package/${file}`), error.message);
      return true;
    });
  });
}

// TypeScript's incremental state is compiler cache: it lists the files of the
// machine that built the package and serves no consumer. 0.2.1 shipped it in
// six packages, because tsc writes it into outDir unless told otherwise.
for (const [name, written, packed] of [
  ['@kimen/catalog', 'dist/tsconfig.tsbuildinfo', 'package/dist/tsconfig.tsbuildinfo'],
  [
    '@kimen/emitter',
    'dist/nested/tsconfig.tsbuildinfo',
    'package/dist/nested/tsconfig.tsbuildinfo',
  ],
  ['@kimen/angular', 'dist/tsconfig.lib.tsbuildinfo', 'package/tsconfig.lib.tsbuildinfo'],
]) {
  test(`S7 refuses to build a candidate whose ${name} tarball would ship ${packed}`, async (t) => {
    const fixture = await createRepositoryFixture(t);
    const file = join(fixture.packages[name], written);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, '{"version":"6.0.3"}\n');

    await assert.rejects(buildFixture(t, fixture), (error) => {
      assert.equal(
        error.message,
        `${name} tarball ships TypeScript build info ${packed}; keep tsBuildInfoFile outside the files the package packs`,
      );
      return true;
    });
  });
}

test('S7 independent verification refuses a candidate whose tarball ships TypeScript build info', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const built = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, built.archivePath);
  // The catalog packs straight from its directory, so npm pack is its tarball.
  await writeFile(join(fixture.packages['@kimen/catalog'], 'dist', 'tsconfig.tsbuildinfo'), '{}\n');
  const withBuildInfo = (await npmPack(t, fixture.packages['@kimen/catalog'])).bytes;
  const files = new Map();
  for (const { name, file } of built.manifest.packages) {
    files.set(
      file,
      name === '@kimen/catalog' ? withBuildInfo : await readFile(join(directory, file)),
    );
  }
  const manifest = {
    ...built.manifest,
    packages: built.manifest.packages.map(({ name, file }) =>
      packedRecord(name, file, files.get(file)),
    ),
  };
  const { archive, sha256 } = candidateArchive(manifest, files);
  const archivePath = join(directory, 'build-info-candidate.tar');
  await writeFile(archivePath, archive);
  const { verifyCandidate } = await loadSubject();

  await assert.rejects(
    verifyCandidate({ archivePath, expectedSha256: sha256, environment: {} }),
    /@kimen\/catalog tarball ships TypeScript build info package\/dist\/tsconfig\.tsbuildinfo/u,
  );
});

// A published package holds what a consumer uses (scripts/lib/package-contents.mjs).
async function writeInPackage(fixture, name, path, contents) {
  const file = join(fixture.packages[name], path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, contents);
}

for (const [label, name, written, packed] of [
  ['stories', '@kimen/catalog', 'dist/ki-x.stories.js', 'package/dist/ki-x.stories.js'],
  [
    'tests',
    '@kimen/emitter',
    'dist/emission.browser.spec.js',
    'package/dist/emission.browser.spec.js',
  ],
  [
    'tests',
    '@kimen/angular',
    'dist/__screenshots__/button.png',
    'package/__screenshots__/button.png',
  ],
  [
    'fixtures',
    '@kimen/adapter-a2ui',
    'dist/fixtures/surface.json',
    'package/dist/fixtures/surface.json',
  ],
  ['galleries', '@kimen/react', 'dist/gallery.js', 'package/dist/gallery.js'],
  [
    'size-limit entries',
    '@kimen/vue',
    'dist/size-limit/pair.js',
    'package/dist/size-limit/pair.js',
  ],
  [
    'an absolute build path',
    '@kimen/elements',
    'dist/types/home/runner/work/kimen/x.d.ts',
    'package/dist/types/home/runner/work/kimen/x.d.ts',
  ],
  [
    'Stencil build cache',
    '@kimen/elements',
    'dist/types/.stencil/x.d.ts',
    'package/dist/types/.stencil/x.d.ts',
  ],
]) {
  test(`S7 refuses to build a candidate whose ${name} tarball would ship ${label} (${packed})`, async (t) => {
    const fixture = await createRepositoryFixture(t);
    await writeInPackage(fixture, name, written, 'export {};\n');

    await assert.rejects(buildFixture(t, fixture), (error) => {
      assert.equal(
        error.message.startsWith(`${name} tarball ships ${label} ${packed};`),
        true,
        error.message,
      );
      return true;
    });
  });
}

for (const [label, name, path, contents, expected] of [
  [
    'a declaration naming a POSIX build path',
    '@kimen/catalog',
    'dist/index.d.ts',
    "export type Spec = import('/home/runner/work/kimen/src/spec').Spec;\n",
    /@kimen\/catalog tarball ships declarations naming an absolute build path in package\/dist\/index\.d\.ts;/u,
  ],
  [
    'a declaration naming a Windows build path',
    '@kimen/emitter',
    'dist/index.d.ts',
    "export type Spec = import('C:\\\\work\\\\kimen\\\\spec').Spec;\n",
    /@kimen\/emitter tarball ships declarations naming an absolute build path in package\/dist\/index\.d\.ts;/u,
  ],
  [
    'a source map without its sources',
    '@kimen/emitter',
    'dist/index.js.map',
    '{"version":3,"sources":["../src/index.ts"],"mappings":""}\n',
    /@kimen\/emitter tarball ships source maps without their sources package\/dist\/index\.js\.map;/u,
  ],
  [
    'a file nothing reaches',
    '@kimen/tokens',
    'dist/unused.js',
    'export {};\n',
    /@kimen\/tokens tarball ships files no export, manifest field, metadata asset or import reaches package\/dist\/unused\.js;/u,
  ],
]) {
  test(`S7 refuses to build a candidate with ${label}`, async (t) => {
    const fixture = await createRepositoryFixture(t);
    await writeInPackage(fixture, name, path, contents);

    await assert.rejects(buildFixture(t, fixture), expected);
  });
}

test('S7 a file an entry point imports, with a source map that embeds its source, is published', async (t) => {
  const fixture = await createRepositoryFixture(t);
  await writeInPackage(
    fixture,
    '@kimen/catalog',
    'dist/index.js',
    "export * from './helper.js';\n//# sourceMappingURL=index.js.map\n",
  );
  await writeInPackage(
    fixture,
    '@kimen/catalog',
    'dist/helper.js',
    mappedModule('export const helper = 1;', 'helper.js'),
  );
  await writeInPackage(
    fixture,
    '@kimen/catalog',
    'dist/helper.js.map',
    embeddedSourceMap('helper.js'),
  );
  await writeInPackage(
    fixture,
    '@kimen/catalog',
    'dist/index.js.map',
    '{"version":3,"sources":["../src/index.ts"],"sourcesContent":["export * from \'./helper.js\';"],"mappings":""}\n',
  );

  const candidate = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, candidate.archivePath);

  assert.deepEqual(
    packedFiles(directory, fileOf('@kimen/catalog')).filter((path) => path.includes('/dist/')),
    [
      'package/dist/helper.js',
      'package/dist/helper.js.map',
      'package/dist/index.js',
      'package/dist/index.js.map',
    ],
  );
});

test('S7 refuses a module without its map where the build maps every module', async (t) => {
  const fixture = await createRepositoryFixture(t);
  await writeInPackage(
    fixture,
    '@kimen/emitter',
    'dist/index.js',
    mappedModule("export * from './plain.js';", 'index.js'),
  );
  await writeInPackage(fixture, '@kimen/emitter', 'dist/plain.js', 'export {};\n');

  await assert.rejects(
    buildFixture(t, fixture),
    /@kimen\/emitter tarball ships modules without a source map package\/dist\/plain\.js;/u,
  );
});

test('S7 refuses a link to a source map the tarball does not ship', async (t) => {
  const fixture = await createRepositoryFixture(t);
  await rm(join(fixture.packages['@kimen/tokens'], 'dist', 'index.js.map'));

  await assert.rejects(
    buildFixture(t, fixture),
    /@kimen\/tokens tarball ships links to source maps it does not ship in package\/dist\/index\.js;/u,
  );
});

test('S7 publishes a named generated module without a map, and refuses one that keeps it', async (t) => {
  const fixture = await createRepositoryFixture(t);
  await writeInPackage(
    fixture,
    '@kimen/catalog',
    'dist/index.js',
    mappedModule("export * from './generated/catalog.js';", 'index.js'),
  );
  await writeInPackage(fixture, '@kimen/catalog', 'dist/generated/catalog.js', 'export {};\n');

  const candidate = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, candidate.archivePath);
  assert.equal(
    packedFiles(directory, fileOf('@kimen/catalog')).includes('package/dist/generated/catalog.js'),
    true,
  );

  await writeInPackage(
    fixture,
    '@kimen/catalog',
    'dist/generated/catalog.js',
    mappedModule('export {};', 'catalog.js'),
  );
  await writeInPackage(
    fixture,
    '@kimen/catalog',
    'dist/generated/catalog.js.map',
    embeddedSourceMap('catalog.js'),
  );
  await assert.rejects(
    buildFixture(t, fixture),
    /@kimen\/catalog tarball ships a source map for the unmapped generated modules package\/dist\/generated\/catalog\.js;/u,
  );
});

test('refuses a tarball over its packed-size budget', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const { packed } = packageContentRules['@kimen/emitter'].budget;
  // Random bytes do not compress: the tarball grows with them.
  await writeInPackage(
    fixture,
    '@kimen/emitter',
    'dist/index.js',
    mappedModule(`// ${randomBytes(packed + 1024).toString('base64')}\nexport {};`, 'index.js'),
  );

  await assert.rejects(
    buildFixture(t, fixture),
    /@kimen\/emitter tarball is \d+ B, over its \d+ B budget; raising it needs the founder's approval/u,
  );
});

test('refuses a tarball that unpacks over its budget', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const { unpacked } = packageContentRules['@kimen/emitter'].budget;
  // Repetition compresses to almost nothing: only the unpacked size grows.
  await writeInPackage(
    fixture,
    '@kimen/emitter',
    'dist/index.js',
    mappedModule(`// ${'a'.repeat(unpacked + 1)}`, 'index.js'),
  );

  await assert.rejects(
    buildFixture(t, fixture),
    /@kimen\/emitter unpacks to \d+ B, over its \d+ B budget; raising it needs the founder's approval/u,
  );
});

test('measurement reports every staged tarball and proposed caps even when a budget is exceeded', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const { unpacked } = packageContentRules['@kimen/emitter'].budget;
  await writeInPackage(
    fixture,
    '@kimen/emitter',
    'dist/index.js',
    mappedModule(`// ${'a'.repeat(unpacked + 1)}`, 'index.js'),
  );

  const { runCandidateCli } = await import('../release/candidate-cli.mjs');
  const output = [];
  const report = await runCandidateCli({
    arguments_: ['measure', '--repository-root', fixture.root],
    stdout: { write: (chunk) => output.push(chunk) },
  });
  assert.deepEqual(JSON.parse(output.join('')), report);
  assert.deepEqual(
    report.packages.map(({ name }) => name),
    packageNames,
  );
  const emitter = report.packages.find(({ name }) => name === '@kimen/emitter');
  assert.ok(emitter.unpacked > emitter.budget.unpacked);
  assert.match(emitter.violation, /unpacks to .* over its .* budget/u);
  assert.equal(emitter.measuredPlus64.unpacked, emitter.unpacked + 64);
  assert.equal(emitter.measuredPlus64.packed, emitter.packed + 64);
  await assert.rejects(buildFixture(t, fixture), /@kimen\/emitter unpacks to/u);
});

test('S7 dry run reports caps and contents alongside malformed, missing, and unstaged packages', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const { packed, unpacked } = packageContentRules['@kimen/emitter'].budget;
  await writeInPackage(
    fixture,
    '@kimen/emitter',
    'dist/index.js',
    mappedModule(
      `// ${randomBytes(packed + 4096).toString('base64')}\n// ${'a'.repeat(unpacked)}\nexport {};`,
      'index.js',
    ),
  );
  await writeInPackage(fixture, '@kimen/emitter', 'dist/discard.spec.js', 'export {};\n');
  await rm(join(fixture.packages['@kimen/angular'], 'dist'), { recursive: true });
  await writeInPackage(fixture, '@kimen/react', 'package.json', '{');
  await rm(join(fixture.packages['@kimen/vue'], 'package.json'));

  await assert.rejects(buildFixture(t, fixture, { mode: 'dry-run', tag: null }), (error) => {
    assert.match(error.message, /@kimen\/emitter tarball ships tests/u);
    assert.match(error.message, /@kimen\/emitter tarball is \d+ B, over/u);
    assert.match(error.message, /@kimen\/emitter unpacks to \d+ B, over/u);
    assert.match(error.message, /@kimen\/angular[^\n]*dist/u);
    assert.match(error.message, /@kimen\/react: Cannot read candidate package manifest/u);
    assert.match(error.message, /@kimen\/vue: Cannot read candidate package manifest/u);
    return true;
  });

  const { measureCandidatePackages } = await loadSubject();
  const report = await measureCandidatePackages({
    repositoryRoot: fixture.root,
    packageDirectories: fixture.packageDirectories,
  });
  assert.equal(report.packages.length, packageNames.length);
  assert.match(
    report.packages.find(({ name }) => name === '@kimen/emitter').violation,
    /unpacks to/u,
  );
  const angular = report.packages.find(({ name }) => name === '@kimen/angular');
  assert.equal(angular.packed, null);
  assert.match(angular.violation, /dist/u);
  for (const name of ['@kimen/react', '@kimen/vue']) {
    const row = report.packages.find((entry) => entry.name === name);
    assert.equal(row.packed, null);
    assert.match(row.violation, /Cannot read candidate package manifest/u);
  }
});

test('measurement uses the actual gzip bytes verified by the candidate', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const built = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, built.archivePath);
  const { measureCandidatePackages } = await import(subjectUrl.href);
  const report = await measureCandidatePackages({
    repositoryRoot: fixture.root,
    packageDirectories: fixture.packageDirectories,
  });

  for (const { name, packed } of report.packages) {
    const tarball = await readFile(join(directory, fileOf(name)));
    assert.equal(packed, tarball.length, name);
  }
});

test('S7 independent verification rejects an MCP archive above the measured packed cap', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const { packed, unpacked } = packageContentRules[mcpName].budget;
  await writeInPackage(fixture, mcpName, 'README.md', 'a'.repeat(packed + 1024));
  const built = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, built.archivePath);
  const files = new Map(
    await Promise.all(
      built.manifest.packages.map(async ({ file }) => [
        file,
        await readFile(join(directory, file)),
      ]),
    ),
  );
  const mcpFile = fileOf(mcpName);
  const original = files.get(mcpFile);
  const tar = gunzipSync(original);
  const larger = gzipSync(tar, { level: 0 });
  assert.ok(original.length <= packed);
  assert.ok(tar.length <= unpacked);
  assert.ok(larger.length > packed);
  files.set(mcpFile, larger);
  const manifest = {
    ...built.manifest,
    packages: built.manifest.packages.map(({ name, file }) =>
      packedRecord(name, file, files.get(file)),
    ),
  };
  const { archive, sha256 } = candidateArchive(manifest, files);
  const archivePath = join(directory, 'oversize-mcp-candidate.tar');
  await writeFile(archivePath, archive);
  const { verifyCandidate } = await loadSubject();

  await assert.rejects(verifyCandidate({ archivePath, expectedSha256: sha256, environment: {} }), {
    message: `${mcpName} tarball is ${larger.length} B, over its ${packed} B budget; raising it needs the founder's approval`,
  });
});

test('S7 independent verification refuses a candidate whose tarball ships a file nothing reaches', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const built = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, built.archivePath);
  await writeInPackage(fixture, '@kimen/tokens', 'dist/unused.js', 'export {};\n');
  const withUnused = (await npmPack(t, fixture.packages['@kimen/tokens'])).bytes;
  const files = new Map();
  for (const { name, file } of built.manifest.packages) {
    files.set(file, name === '@kimen/tokens' ? withUnused : await readFile(join(directory, file)));
  }
  const manifest = {
    ...built.manifest,
    packages: built.manifest.packages.map(({ name, file }) =>
      packedRecord(name, file, files.get(file)),
    ),
  };
  const { archive, sha256 } = candidateArchive(manifest, files);
  const archivePath = join(directory, 'unreachable-candidate.tar');
  await writeFile(archivePath, archive);
  const { verifyCandidate } = await loadSubject();

  await assert.rejects(
    verifyCandidate({ archivePath, expectedSha256: sha256, environment: {} }),
    /@kimen\/tokens tarball ships files no export, manifest field, metadata asset or import reaches package\/dist\/unused\.js;/u,
  );
});

test('S7 a candidate built from complete packages carries LICENSE and NOTICE in every tarball', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const result = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, result.archivePath);

  for (const { file } of result.manifest.packages) {
    const listing = run('tar', ['-tzf', join(directory, file)], directory).split('\n');
    assert.equal(listing.includes('package/LICENSE'), true, `${file} has no LICENSE`);
    assert.equal(listing.includes('package/NOTICE'), true, `${file} has no NOTICE`);
  }
});

test('S7 rejects a prepack lifecycle hook before npm can execute it', async (t) => {
  const fixture = await createRepositoryFixture(t, {
    scripts: {
      '@kimen/elements': {
        prepack: "node -e \"require('node:fs').writeFileSync('lifecycle-executed', 'bad')\"",
      },
    },
  });
  const sentinel = join(fixture.packages['@kimen/elements'], 'lifecycle-executed');

  await assert.rejects(buildFixture(t, fixture), /lifecycle|prepack/i);
  await assert.rejects(access(sentinel), { code: 'ENOENT' });
});

test('S7 rejects publish lifecycle hooks in candidate manifests', async (t) => {
  const fixture = await createRepositoryFixture(t, {
    scripts: {
      '@kimen/tokens': { publish: 'node publish.js', postpublish: 'node postpublish.js' },
    },
  });

  await assert.rejects(buildFixture(t, fixture), /lifecycle|publish|postpublish/i);
});

test('S7 packs the MCP executable without publishing its development workspace dependencies', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const candidate = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, candidate.archivePath);
  const packed = JSON.parse(
    run('tar', ['-xOzf', `kimen-mcp-server-${version}.tgz`, 'package/package.json'], directory),
  );
  assert.equal(packed.license, 'Apache-2.0');
  assert.equal(packed.bin['kimen-mcp'], `./${mcpBin}`);
  assert.deepEqual(packed.files, mcpFixtureFields.files);
  assert.deepEqual(packed.exports, mcpFixtureFields.exports);
  assert.deepEqual(packed.repository, repositoryMetadata('mcp-server'));
  assert.equal(packed.dependencies, undefined);
  assert.deepEqual(packed.peerDependencies, {
    ...mcpFixtureFields.peerDependencies,
    '@kimen/catalog': version,
  });
  assert.deepEqual(packed.peerDependenciesMeta, mcpFixtureFields.peerDependenciesMeta);
  assert.doesNotMatch(JSON.stringify(packed), /workspace:/u);
});

function packedFiles(directory, file) {
  return run('tar', ['-tzf', join(directory, file)], directory)
    .split('\n')
    .sort();
}

function packedManifest(directory, file) {
  return JSON.parse(
    run('tar', ['-xOzf', join(directory, file), 'package/package.json'], directory),
  );
}

// npm pack of a package directory exactly as the candidate builder runs it.
async function npmPack(t, directory) {
  const home = await mkdtemp(join(tmpdir(), 'kimen-release-candidate-pack-'));
  t.after(() => rm(home, { force: true, recursive: true }));
  await writeFile(join(home, '.npmrc'), '');
  const result = spawnSync(
    'npm',
    ['pack', '--ignore-scripts', '--json', '--pack-destination', home],
    {
      cwd: directory,
      encoding: 'utf8',
      env: {
        HOME: home,
        LC_ALL: 'C',
        PATH: process.env.PATH,
        npm_config_cache: join(home, '.npm-cache'),
        npm_config_ignore_scripts: 'true',
        npm_config_offline: 'true',
        npm_config_userconfig: join(home, '.npmrc'),
      },
    },
  );
  assert.equal(result.status, 0, result.stderr);
  const [{ filename, files }] = JSON.parse(result.stdout);
  return {
    bytes: await readFile(join(home, filename)),
    files: files.map(({ path }) => `package/${path}`).sort(),
  };
}

for (const [name, dependency] of [
  ['@kimen/emitter', '@kimen/catalog'],
  ['@kimen/adapter-a2ui', '@kimen/catalog'],
  ['@kimen/adapter-mcp-apps', '@kimen/catalog'],
  ['@kimen/react', '@kimen/elements'],
  ['@kimen/vue', '@kimen/elements'],
]) {
  test(`S7 packs ${name} with its ${dependency} range rewritten to the candidate version`, async (t) => {
    const fixture = await createRepositoryFixture(t);
    const candidate = await buildFixture(t, fixture);
    const { directory } = await extractCandidate(t, candidate.archivePath);
    const packed = packedManifest(directory, fileOf(name));
    const source = JSON.parse(await readFile(join(fixture.packages[name], 'package.json'), 'utf8'));

    assert.deepEqual(packed.dependencies, { [dependency]: version });
    assert.equal(packed.devDependencies, undefined);
    assert.doesNotMatch(JSON.stringify(packed), /workspace:/u);
    // Only the rewritten ranges and the dropped development dependencies differ.
    const rest = { ...source };
    delete rest.devDependencies;
    assert.deepEqual(packed, { ...rest, dependencies: { [dependency]: version } });
    // The staged copy packs the files npm packs from the package directory.
    assert.deepEqual(
      packedFiles(directory, fileOf(name)),
      (await npmPack(t, fixture.packages[name])).files,
    );
  });
}

async function listFiles(directory, prefix = '') {
  const { readdir } = await import('node:fs/promises');
  const files = [];
  for (const entry of await readdir(join(directory, prefix), { withFileTypes: true })) {
    const path = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) files.push(...(await listFiles(directory, path)));
    else files.push(path);
  }
  return files;
}

test('S7 packs @kimen/angular from the directory its build writes, with the source legal files and README', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const candidate = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, candidate.archivePath);
  const file = fileOf(angularName);
  const source = JSON.parse(
    await readFile(join(fixture.packages[angularName], 'package.json'), 'utf8'),
  );

  assert.deepEqual(packedManifest(directory, file), {
    ...builtManifest(source),
    dependencies: { '@kimen/elements': version },
  });
  const built = (await listFiles(join(fixture.packages[angularName], 'dist'))).filter(
    (path) => path !== 'package.json',
  );
  assert.deepEqual(
    packedFiles(directory, file),
    [...new Set([...built, 'LICENSE', 'NOTICE', 'README.md', 'package.json'])]
      .map((path) => `package/${path}`)
      .sort(),
  );
  // The README, licence and notices are the source ones, not the build's copy.
  assert.equal(
    run('tar', ['-xOzf', join(directory, file), 'package/README.md'], directory),
    `# ${angularName}`,
  );
  assert.equal(
    run('tar', ['-xOzf', join(directory, file), 'package/NOTICE'], directory),
    'Kimen fixture notices',
  );
});

for (const [label, builtOverrides, pattern] of [
  [
    'a build of another version',
    { version: '1.2.2' },
    /@kimen\/angular dist\/package\.json version differs from its source manifest; rebuild it/u,
  ],
  [
    'a build with other runtime dependencies',
    { dependencies: { '@kimen/elements': 'workspace:*', tslib: '2.9.1' } },
    /@kimen\/angular dist\/package\.json dependencies differs from its source manifest/u,
  ],
  [
    'a build for another repository directory',
    { repository: { type: 'git', url: repositoryUrl, directory: 'packages/react' } },
    /@kimen\/angular dist\/package\.json repository differs from its source manifest/u,
  ],
  ['no build at all', null, /@kimen\/angular has no readable dist\/package\.json; build it first/u],
]) {
  test(`S7 refuses to pack @kimen/angular from ${label}`, async (t) => {
    const fixture = await createRepositoryFixture(t, {
      builtOverrides: { [angularName]: builtOverrides },
    });
    await assert.rejects(buildFixture(t, fixture), pattern);
  });
}

// The entries of a tarball as path, mode and content, without package.json.
async function tarballFiles(t, bytes) {
  const directory = await mkdtemp(join(tmpdir(), 'kimen-release-candidate-entries-'));
  t.after(() => rm(directory, { force: true, recursive: true }));
  await writeFile(join(directory, 'package.tgz'), bytes);
  run('tar', ['-xzf', 'package.tgz'], directory);
  const entries = [];
  for (const path of (await listFiles(join(directory, 'package'))).sort()) {
    if (path === 'package.json') continue;
    const file = join(directory, 'package', path);
    entries.push([
      path,
      (await stat(file)).mode & 0o777,
      (await readFile(file)).toString('base64'),
    ]);
  }
  return entries;
}

test("S7 packs every package without a workspace runtime range with npm's files and a release manifest", async (t) => {
  const fixture = await createRepositoryFixture(t, {
    scripts: { '@kimen/tokens': { build: 'node build.mjs' } },
    manifestOverrides: { '@kimen/catalog': { nx: { tags: ['scope:catalog'] } } },
  });
  const candidate = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, candidate.archivePath);

  for (const name of ['@kimen/elements', '@kimen/tokens', '@kimen/catalog']) {
    const direct = await npmPack(t, fixture.packages[name]);
    const packed = await readFile(join(directory, fileOf(name)));
    assert.deepEqual(await tarballFiles(t, packed), await tarballFiles(t, direct.bytes), name);
    const source = JSON.parse(await readFile(join(fixture.packages[name], 'package.json'), 'utf8'));
    const published = Object.fromEntries(
      Object.entries(source).filter(
        ([field]) => !['devDependencies', 'nx', 'scripts'].includes(field),
      ),
    );
    assert.deepEqual(packedManifest(directory, fileOf(name)), published, name);
  }
  // The repository fields were really there to remove.
  const source = async (name) =>
    JSON.parse(await readFile(join(fixture.packages[name], 'package.json'), 'utf8'));
  assert.ok((await source('@kimen/elements')).devDependencies);
  assert.ok((await source('@kimen/tokens')).scripts);
  assert.ok((await source('@kimen/catalog')).nx);
});

for (const [label, overrides, pattern] of [
  [
    'a workspace range other than workspace:*',
    { '@kimen/emitter': { dependencies: { '@kimen/catalog': 'workspace:^' } } },
    /@kimen\/emitter dependencies can only use workspace:\* on a release package; @kimen\/catalog is workspace:\^/u,
  ],
  [
    'a workspace range on a package outside the release set',
    { '@kimen/adapter-a2ui': { dependencies: { '@kimen/nx-plugin': 'workspace:*' } } },
    /@kimen\/adapter-a2ui dependencies can only use workspace:\* on a release package; @kimen\/nx-plugin/u,
  ],
  [
    'a workspace peer range on a package published later',
    { '@kimen/catalog': { peerDependencies: { '@kimen/emitter': 'workspace:*' } } },
    /@kimen\/catalog peerDependencies needs @kimen\/emitter, which must be published before it/u,
  ],
  [
    'a workspace range in the MCP server runtime fields',
    { [mcpName]: { optionalDependencies: { '@kimen/elements': 'workspace:*' } } },
    /mcp-server.*optionalDependencies/u,
  ],
]) {
  test(`S7 refuses ${label} before packing`, async (t) => {
    const fixture = await createRepositoryFixture(t, { manifestOverrides: overrides });
    await assert.rejects(buildFixture(t, fixture), pattern);
  });
}

for (const [label, dependencies, pattern] of [
  [
    'at another version',
    { '@kimen/elements': '^1.2.3' },
    /@kimen\/catalog packed dependencies\.@kimen\/elements must be 1\.2\.3, a package of this candidate; found \^1\.2\.3/u,
  ],
  [
    'outside the candidate',
    { '@kimen/nx-plugin': version },
    /@kimen\/catalog packed dependencies\.@kimen\/nx-plugin must be 1\.2\.3, a package of this candidate/u,
  ],
]) {
  test(`S7 refuses a packed Kimen runtime dependency ${label}`, async (t) => {
    const fixture = await createRepositoryFixture(t, {
      manifestOverrides: { '@kimen/catalog': { dependencies: { zod: '4.6.7', ...dependencies } } },
    });
    await assert.rejects(buildFixture(t, fixture), pattern);
  });
}

test('S7 independent verification refuses a candidate whose tarball still carries a workspace range', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const built = await buildFixture(t, fixture);
  const { directory } = await extractCandidate(t, built.archivePath);
  // The emitter as npm packs it straight from its directory: workspace:* intact.
  // Without development dependencies, it differs from the release only there.
  const emitterManifest = join(fixture.packages['@kimen/emitter'], 'package.json');
  const { devDependencies, ...runtime } = JSON.parse(await readFile(emitterManifest, 'utf8'));
  assert.ok(devDependencies);
  await writeFile(emitterManifest, `${JSON.stringify(runtime, null, 2)}\n`);
  const unstaged = (await npmPack(t, fixture.packages['@kimen/emitter'])).bytes;
  const files = new Map();
  for (const { name, file } of built.manifest.packages) {
    files.set(file, name === '@kimen/emitter' ? unstaged : await readFile(join(directory, file)));
  }
  const manifest = {
    ...built.manifest,
    packages: built.manifest.packages.map(({ name, file }) =>
      packedRecord(name, file, files.get(file)),
    ),
  };
  const { archive, sha256 } = candidateArchive(manifest, files);
  const archivePath = join(directory, 'tampered-candidate.tar');
  await writeFile(archivePath, archive);
  const { verifyCandidate } = await loadSubject();

  await assert.rejects(
    verifyCandidate({ archivePath, expectedSha256: sha256, environment: {} }),
    /@kimen\/emitter packed dependencies\.@kimen\/catalog must be a registry range, not workspace:/u,
  );
});

for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
  test(`S7 rejects MCP runtime ${field} before packing`, async (t) => {
    const fixture = await createRepositoryFixture(t, {
      mcpManifest: { [field]: { zod: '4.6.7' } },
    });
    await assert.rejects(buildFixture(t, fixture), new RegExp(`mcp-server.*${field}`, 'u'));
  });
}

test('S7 candidate building rejects a binary that reports a different release version', async (t) => {
  const fixture = await createRepositoryFixture(t);
  await writeMcpFixtureFiles(fixture.packages[mcpName], '1.2.2');
  await assert.rejects(buildFixture(t, fixture), /serverInfo kimen@1\.2\.3/u);
});

test('S8 candidate building rejects a bundled npm package absent from the packed notice', async (t) => {
  const fixture = await createRepositoryFixture(t);
  await writeMcpFixtureFiles(fixture.packages[mcpName], version, [
    { name: 'new-library', version: '1.0.0', license: 'MIT' },
  ]);
  await assert.rejects(
    buildFixture(t, fixture),
    /missing the notice section for new-library \(MIT\)/u,
  );
});

test('S7 independent verification accepts the exact immutable candidate', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const candidate = await buildFixture(t, fixture);
  const { verifyCandidate } = await loadSubject();
  const verified = await verifyCandidate({
    archivePath: candidate.archivePath,
    expectedSha256: candidate.candidateSha256,
    environment: {},
  });

  assert.equal(verified.candidateSha256, candidate.candidateSha256);
  assert.deepEqual(verified.manifest, candidate.manifest);
  assert.deepEqual(verified.mcpServer, {
    name: mcpName,
    source: 'tarball',
    workspaceLinked: false,
  });
});

test('S7 independent verification blocks candidate-byte tampering', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const candidate = await buildFixture(t, fixture);
  const { verifyCandidate } = await loadSubject();
  await appendFile(candidate.archivePath, Buffer.from([0]));

  await assert.rejects(
    verifyCandidate({
      archivePath: candidate.archivePath,
      expectedSha256: candidate.candidateSha256,
      environment: {},
    }),
    /candidate.*sha-?256|digest.*mismatch|immutable/i,
  );
});

test('S7 independent verifier fails closed if OIDC authority is present', async (t) => {
  const fixture = await createRepositoryFixture(t);
  const candidate = await buildFixture(t, fixture);
  const { verifyCandidate } = await loadSubject();

  await assert.rejects(
    verifyCandidate({
      archivePath: candidate.archivePath,
      expectedSha256: candidate.candidateSha256,
      environment: {
        ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'ephemeral-fixture-token',
        ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example.invalid',
      },
    }),
    /verif.*(?:no OIDC|identity)|OIDC.*verif/i,
  );
});

test('S7 dry-run stops after verification without publication authority', async () => {
  const input = publicationInput({
    manifest: aCandidateManifest({ mode: 'dry-run', tag: null }),
    authority: { kind: 'none' },
  });

  assert.deepEqual(await evaluate(input), { status: 'validation-only', actions: [] });
});

test('S7 dry-run rejects OIDC instead of carrying dormant publication authority', async () => {
  const input = publicationInput({
    manifest: aCandidateManifest({ mode: 'dry-run', tag: null }),
  });

  await assert.rejects(evaluate(input), /dry-run.*OIDC|OIDC.*dry-run|validation-only/i);
});

test('S7 publication accepts complete same-artifact evidence and npm 11.5.1', async () => {
  const result = await evaluate(publicationInput());

  assert.equal(result.status, 'eligible');
  assert.deepEqual(
    result.actions.map(({ name, action }) => ({ name, action })),
    packageNames.map((name) => ({ name, action: 'publish' })),
  );
});

test('S7 requires Animation enrollment before publishing the frozen candidate', async () => {
  const input = publicationInput();
  input.registry['@kimen/animation'] = { exists: false, versions: {} };

  await assert.rejects(evaluate(input), /First publication for @kimen\/animation is ineligible/u);
});

test('S7 first publication of a generative package fails closed until its name exists', async () => {
  const input = publicationInput();
  input.registry['@kimen/emitter'] = { exists: false, versions: {} };

  await assert.rejects(evaluate(input), /First publication for @kimen\/emitter is ineligible/u);
});

test('S7 publication rejects browser evidence for rebuilt bytes', async () => {
  const input = publicationInput();
  input.browserEvidence.webkit.candidateSha256 = 'd'.repeat(64);

  await assert.rejects(evaluate(input), /webkit.*(?:candidate|digest)|same.*artifact|rebuilt/i);
});

test('S7 publication rejects browser evidence for a different artifact ID', async () => {
  const input = publicationInput();
  input.browserEvidence.firefox.artifactId = artifactId + 1;

  await assert.rejects(evaluate(input), /firefox.*artifact|same.*artifact/i);
});

test('S7 publication rejects verification evidence that had OIDC authority', async () => {
  const input = publicationInput();
  input.verificationEvidence.oidc = true;

  await assert.rejects(evaluate(input), /verif.*(?:no OIDC|identity)|OIDC.*verif/i);
});

test('S7 publication rejects npm older than 11.5.1', async () => {
  const input = publicationInput({ npmVersion: '11.5.0' });

  await assert.rejects(evaluate(input), /npm.*11\.5\.1|11\.5\.0.*unsupported/i);
});

test('S7 publication rejects long-lived npm credentials', async () => {
  const input = publicationInput({ environment: { NPM_TOKEN: 'durable-fixture-token' } });

  await assert.rejects(evaluate(input), /long-lived|NPM_TOKEN|durable.*credential/i);
});

test('S7 publication accepts only release-scoped OIDC authority', async () => {
  const input = publicationInput({
    authority: {
      kind: 'oidc',
      workflow: '.github/workflows/other.yml',
      environment: 'development',
    },
  });

  await assert.rejects(evaluate(input), /release.*OIDC|OIDC.*scope|workflow|environment/i);
});

test('S7 publication fails when trusted publisher configuration is missing', async () => {
  const input = publicationInput();
  input.trustedPublishers['@kimen/tokens'].configured = false;

  await assert.rejects(evaluate(input), /trusted publisher.*tokens|tokens.*trusted publisher/i);
});

test('S7 first publication fails closed without a token bootstrap exception', async () => {
  const input = publicationInput();
  input.registry['@kimen/elements'] = { exists: false, versions: {} };
  input.trustedPublishers['@kimen/elements'].configured = false;

  await assert.rejects(
    evaluate(input),
    /first publication|package.*does not exist|bootstrap.*forbidden/i,
  );
});

test('S7 partial retry skips the identical published package and publishes only the missing one', async () => {
  const input = publicationInput();
  input.registry['@kimen/elements'].versions[version] = {
    integrity: elementsIntegrity,
  };

  const result = await evaluate(input);

  assert.equal(result.status, 'eligible');
  assert.deepEqual(
    result.actions.map(({ name, action }) => ({ name, action })),
    packageNames.map((name) => ({
      name,
      action: name === '@kimen/elements' ? 'skip' : 'publish',
    })),
  );
});

test('S7 partial retry treats conflicting registry integrity as a security failure', async () => {
  const input = publicationInput();
  input.registry['@kimen/elements'].versions[version] = {
    integrity: `sha512-${Buffer.alloc(64, 9).toString('base64')}`,
  };

  await assert.rejects(
    evaluate(input),
    /integrity.*conflict|conflicting.*integrity|security failure/i,
  );
});

test('S7 idempotent retry skips all packages when their immutable versions already match', async () => {
  const input = publicationInput();
  for (const name of packageNames) {
    input.registry[name].versions[version] = { integrity: integrityOf(name) };
  }

  const result = await evaluate(input);

  assert.equal(result.status, 'eligible');
  assert.deepEqual(
    result.actions.map(({ name, action }) => ({ name, action })),
    packageNames.map((name) => ({ name, action: 'skip' })),
  );
});
