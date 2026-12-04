// @spec:018-project-integrity-hardening#S8
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, expect, it } from 'vitest';

import { installLockedConsumer } from '../release/consumer-install.mjs';

const scratch = [];

afterEach(async () => {
  await Promise.all(scratch.splice(0).map((path) => rm(path, { force: true, recursive: true })));
});

async function manifest(directory, value) {
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'package.json'), JSON.stringify(value));
}

async function pack(directory, value) {
  const source = join(directory, 'source');
  await manifest(join(source, 'package'), value);
  const archive = join(directory, 'candidate.tgz');
  execFileSync('tar', ['--format=ustar', '-czf', archive, '-C', source, 'package'], {
    env: { ...process.env, COPYFILE_DISABLE: '1' },
  });
  return archive;
}

async function linkDependency(importerModules, name, target) {
  const link = join(importerModules, name);
  await mkdir(dirname(link), { recursive: true });
  await symlink(target, link, 'dir');
}

async function storedPackage(workspace, name, version, dependencies) {
  const modules = join(workspace, 'node_modules/.pnpm', `${name}@${version}`, 'node_modules');
  const directory = join(modules, name);
  await manifest(directory, { name, version, dependencies });
  return { modules, directory };
}

async function fixture(optionalDependencies) {
  const directory = await realpath(await mkdtemp(join(tmpdir(), 'kimen-locked-consumer-')));
  scratch.push(directory);
  const workspace = join(directory, 'workspace');
  const tokens = join(workspace, 'packages/tokens/node_modules');
  const dependencies = { 'fixture-a': '1.0.0', 'fixture-b': '1.0.0' };
  const archive = await pack(directory, {
    name: '@kimen/tokens',
    version: '1.0.0',
    dependencies,
    optionalDependencies,
  });
  const a = await storedPackage(workspace, 'fixture-a', '1.0.0', { 'fixture-lib': '^1.0.0' });
  const b = await storedPackage(workspace, 'fixture-b', '1.0.0', { 'fixture-lib': '^1.0.0' });
  const first = await storedPackage(workspace, 'fixture-lib', '1.1.0');
  const second = await storedPackage(workspace, 'fixture-lib', '2.0.0');
  await writeFile(
    join(workspace, 'pnpm-workspace.yaml'),
    'overrides:\n  fixture-b>fixture-lib: 2.0.0\n',
  );
  await Promise.all([
    linkDependency(tokens, 'fixture-a', a.directory),
    linkDependency(tokens, 'fixture-b', b.directory),
    linkDependency(a.modules, 'fixture-lib', first.directory),
    linkDependency(b.modules, 'fixture-lib', second.directory),
  ]);
  return { directory, workspace, archive };
}

it('S8 recreates distinct pnpm dependency resolutions in a stock npm lock without registry metadata', async () => {
  const { directory, workspace, archive } = await fixture();
  const root = join(directory, 'consumer');
  await mkdir(root);
  await installLockedConsumer({
    root,
    repositoryRoot: workspace,
    tarballs: new Map([['@kimen/tokens', archive]]),
    managers: ['npm'],
  });

  const resolvedVersion = (name) =>
    createRequire(join(root, 'node_modules', name, 'package.json'))('fixture-lib/package.json')
      .version;
  expect(resolvedVersion('fixture-a')).toBe('1.1.0');
  expect(resolvedVersion('fixture-b')).toBe('2.0.0');
  const { packages } = JSON.parse(await readFile(join(root, 'package-lock.json'), 'utf8'));
  expect(
    Object.values(packages)
      .slice(1)
      .every((entry) => entry.resolved.startsWith('file:')),
  ).toBe(true);
});

it('S8 locks a pnpm consumer when an optional dependency is absent from the workspace store', async () => {
  const { directory, workspace, archive } = await fixture({ 'fixture-optional': '1.0.0' });
  const root = join(directory, 'consumer');
  await mkdir(root);
  await installLockedConsumer({
    root,
    repositoryRoot: workspace,
    tarballs: new Map([['@kimen/tokens', archive]]),
    managers: ['pnpm'],
  });
  const lock = await readFile(join(root, 'pnpm-lock.yaml'), 'utf8');
  expect(lock).toMatch(/tarball: file:tarballs\/[^/]+\/candidate\.tgz/u);
  expect(lock).not.toContain('fixture-optional');
});

it('S8 rejects a packed React peer range that stock npm could previously override', async () => {
  const directory = await realpath(await mkdtemp(join(tmpdir(), 'kimen-incompatible-peer-')));
  scratch.push(directory);
  const workspace = join(directory, 'workspace');
  const wrapper = join(workspace, 'packages/react');
  const react = await storedPackage(workspace, 'react', '19.3.1');
  await linkDependency(join(wrapper, 'node_modules'), 'react', react.directory);
  await writeFile(join(workspace, 'pnpm-workspace.yaml'), 'overrides:\n  react: 19.3.1\n');
  const archive = await pack(directory, {
    name: '@kimen/react',
    version: '1.2.3',
    peerDependencies: { react: '=99.0.0' },
  });
  const root = join(directory, 'consumer');
  await mkdir(root);
  await expect(
    installLockedConsumer({
      root,
      repositoryRoot: workspace,
      importer: wrapper,
      frameworks: ['react@19.3.1'],
      tarballs: new Map([['@kimen/react', archive]]),
      managers: ['npm'],
    }),
  ).rejects.toThrow(/@kimen\/react@1\.2\.3 peerDependencies\.react requires =99\.0\.0.*19\.3\.1/u);
});

it('S8 checks declared ranges between candidate tarballs', async () => {
  const directory = await realpath(await mkdtemp(join(tmpdir(), 'kimen-incompatible-candidate-')));
  scratch.push(directory);
  const elements = await pack(join(directory, 'elements'), {
    name: '@kimen/elements',
    version: '1.2.3',
  });
  const tokens = await pack(join(directory, 'tokens'), {
    name: '@kimen/tokens',
    version: '1.2.3',
    dependencies: { '@kimen/elements': '^2.0.0' },
  });
  await expect(
    installLockedConsumer({
      root: join(directory, 'consumer'),
      repositoryRoot: directory,
      tarballs: new Map([
        ['@kimen/elements', elements],
        ['@kimen/tokens', tokens],
      ]),
      managers: ['npm'],
    }),
  ).rejects.toThrow(
    /@kimen\/tokens@1\.2\.3 dependencies\.@kimen\/elements requires \^2\.0\.0.*1\.2\.3/u,
  );
});
