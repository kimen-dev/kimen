// Project the frozen pnpm installation into a clean, offline consumer.
import { execFile } from 'node:child_process';
import { copyFile, cp, lstat, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { releasePackages } from './release-plan.mjs';

const execFileAsync = promisify(execFile);
const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url));
const consumerRegistry = 'https://consumer.invalid/';
// Use the pinned parsers in the workspace toolchain.
const fromNx = createRequire(createRequire(import.meta.url).resolve('nx/package.json'));
const { rcompare, satisfies, subset } = fromNx('semver');
const { parse: parseYaml } = fromNx('yaml');

export function workspaceCorepackHome() {
  const { COREPACK_HOME, XDG_CACHE_HOME, LOCALAPPDATA } = process.env;
  const cache =
    XDG_CACHE_HOME ??
    LOCALAPPDATA ??
    join(homedir(), process.platform === 'win32' ? 'AppData/Local' : '.cache');
  return resolve(COREPACK_HOME ?? join(cache, 'node/corepack'));
}

export async function readPackedManifest(tarball) {
  const { stdout } = await execFileAsync('tar', ['-xOzf', tarball, 'package/package.json'], {
    encoding: 'buffer',
    env: { LC_ALL: 'C', PATH: process.env.PATH },
    maxBuffer: 1024 * 1024,
  });
  return stdout;
}

function isWithin(parent, path) {
  const from = relative(parent, path);
  return from !== '..' && !from.startsWith(`..${sep}`) && !isAbsolute(from);
}

async function installedDependency(name, importer, root, optional) {
  const require = createRequire(join(importer, 'package.json'));
  for (const search of require.resolve.paths(`${name}/package.json`)) {
    if (!isWithin(root, search)) continue;
    const path = await realpath(join(search, name)).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (path === null) continue;
    if (!isWithin(join(root, 'node_modules/.pnpm'), path)) {
      throw new Error(`${name} from ${importer} is outside the installed pnpm virtual store`);
    }
    return path;
  }
  if (!optional) throw new Error(`locked pnpm installation has no ${name} from ${importer}`);
  return null;
}

function matchesOverride(selector, name, range) {
  const divider = selector.lastIndexOf('@');
  if (divider <= 0) return selector === name;
  return selector.slice(0, divider) === name && subset(range, selector.slice(divider + 1));
}

function assertDependencyRange({ owner, field, name, range, target, overrides }) {
  if (satisfies(target.version, range)) return;
  // Only dependencies of third-party packages may keep a reviewed workspace
  // override. The workspace cannot change the ranges consumers see in Kimen.
  const reviewed =
    owner.archive === undefined &&
    field !== 'peerDependencies' &&
    Object.entries(overrides).some(([selector, version]) => {
      if (version !== target.version) return false;
      const [first, child] = selector.split('>');
      return child === undefined
        ? matchesOverride(first, name, range)
        : matchesOverride(first, owner.name, owner.version) && matchesOverride(child, name, range);
    });
  if (!reviewed) {
    throw new Error(
      `${owner.name}@${owner.version} ${field}.${name} requires ${range}; locked version is ${target.version}`,
    );
  }
}

// Walk the installed edges, including the workspace's pinned overrides and
// required peers. Optional peers are installed only when another edge needs them.
async function lockedDependencies(tarballs, requestedPackages, frameworks, importer, root) {
  const packages = new Map();
  const candidateIds = new Map();
  const edges = new Map();
  const direct = [];
  const visited = new Set();
  const optionalPeers = [];
  const workspace = await readFile(join(root, 'pnpm-workspace.yaml'), 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return '';
  });
  const overrides = parseYaml(workspace)?.overrides ?? {};
  async function visit(name, from, { optional = false, exact } = {}) {
    if (candidateIds.has(name)) return candidateIds.get(name);
    if (tarballs.has(name)) return visitCandidate(name);
    if (name.startsWith('@kimen/'))
      throw new Error(`candidate has no dependency tarball for ${name}`);
    const directory = await installedDependency(name, from, root, optional);
    if (directory === null) return null;
    const manifest = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'));
    if (manifest.name !== name || (exact !== undefined && manifest.version !== exact)) {
      throw new Error(
        `locked pnpm installation resolved ${name} to ${manifest.name}@${manifest.version}, expected ${exact ?? name}`,
      );
    }
    const id = `${name}@${manifest.version}`;
    if (visited.has(directory)) return id;
    visited.add(directory);
    packages.set(id, { name, version: manifest.version, directory });
    await visitManifest(manifest, directory, id);
    return id;
  }
  async function visitManifest(manifest, from, parent) {
    const owner = packages.get(parent);
    for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
      for (const [name, range] of Object.entries(manifest[field] ?? {})) {
        if (field === 'dependencies' && Object.hasOwn(manifest.optionalDependencies ?? {}, name))
          continue;
        if (field === 'peerDependencies' && manifest.peerDependenciesMeta?.[name]?.optional) {
          optionalPeers.push({ owner, from, field, name, range });
          continue;
        }
        const target = await visit(name, from, { optional: field === 'optionalDependencies' });
        if (target === null) continue;
        assertDependencyRange({
          owner,
          field,
          name,
          range,
          target: packages.get(target),
          overrides,
        });
        const key = `${parent}>${name}`;
        const prior = edges.get(key);
        if (prior && prior.target !== target) {
          throw new Error(
            `locked pnpm installation resolves ${key} to both ${prior.target} and ${target}`,
          );
        }
        edges.set(key, { parent, parentName: manifest.name, name, range, target });
      }
    }
  }
  async function visitCandidate(name) {
    const tarball = tarballs.get(name);
    const source = releasePackages.get(name);
    if (!source) throw new Error(`no workspace importer for ${name}`);
    const manifest = JSON.parse((await readPackedManifest(tarball)).toString('utf8'));
    if (manifest.name !== name)
      throw new Error(`candidate tarball for ${name} contains ${manifest.name}`);
    const id = `${name}@${manifest.version}`;
    const from = resolve(root, dirname(source));
    packages.set(id, { name, version: manifest.version, archive: tarball });
    candidateIds.set(name, id);
    await visitManifest(manifest, from, id);
    return id;
  }
  for (const name of requestedPackages) {
    if (!tarballs.has(name)) throw new Error(`no candidate tarball for ${name}`);
    direct.push(await visit(name, importer));
  }
  for (const specifier of frameworks) {
    const divider = specifier.lastIndexOf('@');
    direct.push(
      await visit(specifier.slice(0, divider), importer, { exact: specifier.slice(divider + 1) }),
    );
  }
  const directPackages = new Map(direct.map((id) => [packages.get(id).name, packages.get(id)]));
  for (const peer of optionalPeers) {
    let target = directPackages.get(peer.name);
    if (!target) {
      target = packages.get(candidateIds.get(peer.name));
      if (!target) {
        const path = await installedDependency(peer.name, peer.from, root, true);
        target = [...packages.values()].find(({ directory }) => directory === path);
      }
    }
    if (target) assertDependencyRange({ ...peer, target, overrides });
  }
  return { packages, edges, direct };
}

function consumerResolutions(graph, files) {
  const names = Object.groupBy([...graph.packages], ([, { name }]) => name);
  const npm = Object.fromEntries(
    Object.entries(names)
      .filter(([, versions]) => versions.length === 1)
      .map(([name, [[id]]]) => [name, files.get(id)]),
  );
  const pnpm = { ...npm };
  // npm may match a parent file override before reaching its nested rules.
  // Prefer version-qualified child rules when their descending precedence
  // reproduces every locked edge. Keep parent scopes for other graphs.
  const ranges = Object.groupBy(graph.edges.values(), ({ name }) => name);
  const versionRouted = new Set();
  for (const [name, versions] of Object.entries(names)) {
    if (versions.length === 1) continue;
    const ordered = versions.toSorted(([, left], [, right]) =>
      rcompare(left.version, right.version),
    );
    const matchesLock = (ranges[name] ?? []).every(
      ({ range, target }) =>
        ordered.find(([, { version }]) => satisfies(version, range))?.[0] === target,
    );
    if (!matchesLock) continue;
    versionRouted.add(name);
    for (const [id] of ordered) npm[id] = files.get(id);
  }
  for (const [selector, { parent, parentName, name, target }] of graph.edges) {
    if (names[name].length === 1) continue;
    pnpm[selector] = files.get(target);
    if (versionRouted.has(name)) continue;
    const key = names[parentName].length === 1 ? parentName : parent;
    const existing = npm[key];
    npm[key] = {
      ...(typeof existing === 'string' ? { '.': existing } : existing),
      [name]: files.get(target),
    };
  }
  const dependencies = Object.fromEntries(
    graph.direct.map((id) => [graph.packages.get(id).name, files.get(id)]),
  );
  return { npm, pnpm, dependencies };
}

export async function installLockedConsumer({
  root,
  tarballs,
  managers,
  requestedPackages = [...tarballs.keys()],
  action,
  frameworks = [],
  importer = workspaceRoot,
  repositoryRoot = workspaceRoot,
  cacheDirectory = join(root, '.cache'),
  npmCache = join(cacheDirectory, 'npm'),
  timeout = 180_000,
}) {
  const graph = await lockedDependencies(
    tarballs,
    requestedPackages,
    frameworks,
    importer,
    await realpath(repositoryRoot),
  );
  const archived = [...graph.packages.values()].flatMap(({ archive }) => archive ?? []);
  const archiveDirectory = join(root, 'tarballs');
  const config = join(root, '.npmrc');
  const globalConfig = join(root, '.npmrc-global');
  const pnpmStore = join(cacheDirectory, 'pnpm-store');
  const env = {
    COPYFILE_DISABLE: '1',
    HOME: root,
    PATH: process.env.PATH,
    LC_ALL: 'C',
    COREPACK_ENABLE_NETWORK: '0',
    COREPACK_HOME: workspaceCorepackHome(),
    XDG_CACHE_HOME: join(cacheDirectory, 'xdg'),
    PNPM_CONFIG_OFFLINE: 'true',
    PNPM_CONFIG_STORE_DIR: pnpmStore,
    pnpm_config_store_dir: pnpmStore,
    pnpm_config_registry: consumerRegistry,
    npm_config_audit: 'false',
    npm_config_cache: npmCache,
    npm_config_fund: 'false',
    npm_config_globalconfig: globalConfig,
    npm_config_ignore_scripts: 'true',
    npm_config_offline: 'true',
    npm_config_registry: consumerRegistry,
    npm_config_update_notifier: 'false',
    npm_config_userconfig: config,
  };
  await Promise.all([
    mkdir(archiveDirectory, { recursive: true }),
    writeFile(config, ''),
    writeFile(globalConfig, ''),
  ]);
  async function run(tool, args) {
    // Let a Corepack shim read the workspace's pin, while pnpm operates on
    // the isolated project. That project has no default manager of its own.
    const pnpm = tool === 'pnpm';
    const commandArgs = pnpm ? [args[0], '--dir', root, ...args.slice(1)] : args;
    try {
      return (
        await execFileAsync(tool, commandArgs, { cwd: pnpm ? workspaceRoot : root, env, timeout })
      ).stdout;
    } catch (error) {
      throw new Error(
        `offline consumer ${tool} ${args[0]} failed: ${error.stderr || error.stdout || error.message}`,
        { cause: error },
      );
    }
  }
  const files = new Map();
  for (const [id, { archive, directory, name, version }] of graph.packages) {
    const staging = join(archiveDirectory, Buffer.from(id).toString('base64url'));
    await mkdir(staging, { recursive: true });
    if (archive !== undefined) {
      const destination = join(staging, basename(archive));
      await copyFile(archive, destination);
      files.set(id, destination);
      continue;
    }
    // The registry already packed this payload. Its installed copy only needs a
    // package/ archive prefix, without pnpm's dependency links.
    const payload = join(staging, 'package');
    const dependencies = join(directory, 'node_modules');
    const leaf = name.startsWith('@') ? name.slice(1) : name;
    const filename = `${leaf.replaceAll('/', '-')}-${version}.tgz`;
    const destination = join(staging, filename);
    await cp(directory, payload, {
      recursive: true,
      filter: async (source) => source !== dependencies && !(await lstat(source)).isSymbolicLink(),
    });
    await run('tar', ['--no-xattrs', '-czf', destination, '-C', staging, 'package']);
    await rm(payload, { recursive: true });
    files.set(id, destination);
  }
  const resolutions = consumerResolutions(
    graph,
    new Map([...files].map(([id, path]) => [id, `file:${relative(root, path)}`])),
  );
  await writeFile(
    join(root, 'package.json'),
    JSON.stringify({
      name: 'kimen-clean-consumer',
      private: true,
      type: 'module',
      dependencies: resolutions.dependencies,
      overrides: resolutions.npm,
    }),
  );
  for (const manager of managers) {
    await rm(join(root, 'node_modules'), { recursive: true, force: true });
    if (manager === 'npm') {
      await run('npm', ['cache', 'add', '--offline', ...archived, ...files.values()]);
      await run('npm', ['install', '--package-lock-only', '--offline', '--ignore-scripts']);
    } else {
      await writeFile(
        join(root, 'pnpm-workspace.yaml'),
        JSON.stringify({ overrides: resolutions.pnpm }),
      );
      await run('pnpm', [
        'install',
        '--lockfile-only',
        '--no-frozen-lockfile',
        '--offline',
        '--ignore-scripts',
      ]);
    }
    const frozenInstall =
      manager === 'npm'
        ? ['ci', '--offline', '--ignore-scripts']
        : ['install', '--frozen-lockfile', '--offline', '--ignore-scripts'];
    if (action === undefined) {
      await run(manager, frozenInstall);
      continue;
    }
    const arguments_ = requestedPackages.map((name) => {
      const path = resolutions.dependencies[name].slice('file:'.length);
      return `./${path}`;
    });
    const lockfile = join(root, manager === 'npm' ? 'package-lock.json' : 'pnpm-lock.yaml');
    const before = await readFile(lockfile);
    await run(manager, [action, ...frozenInstall.slice(1), ...arguments_]);
    if (!before.equals(await readFile(lockfile))) {
      throw new Error(`offline consumer ${manager} ${action} changed its prepared lockfile`);
    }
  }
}
