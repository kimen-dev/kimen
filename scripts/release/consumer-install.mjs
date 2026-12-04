// Project the frozen pnpm installation into a clean, offline consumer.
import { execFile } from 'node:child_process';
import { copyFile, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { releasePackages } from './release-plan.mjs';

const execFileAsync = promisify(execFile);
const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url));
const consumerRegistry = 'https://consumer.invalid/';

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

// Walk the installed edges, including the workspace's pinned overrides and
// required peers. Optional peers are installed only when another edge needs them.
async function lockedDependencies(tarballs, frameworks, importer, root) {
  const packages = new Map();
  const edges = new Map();
  const direct = [];
  const visited = new Set();
  async function visit(name, from, { optional = false, exact } = {}) {
    if (tarballs.has(name)) return null;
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
    packages.set(id, { name, directory });
    await visitManifest(manifest, directory, id);
    return id;
  }
  async function visitManifest(manifest, from, parent) {
    const optional = Object.keys(manifest.optionalDependencies ?? {});
    const peers = Object.keys(manifest.peerDependencies ?? {}).filter(
      (name) => manifest.peerDependenciesMeta?.[name]?.optional !== true,
    );
    for (const name of new Set([
      ...Object.keys(manifest.dependencies ?? {}),
      ...optional,
      ...peers,
    ])) {
      const target = await visit(name, from, { optional: optional.includes(name) });
      if (target === null) continue;
      const key = `${parent}>${name}`;
      const prior = edges.get(key);
      if (prior && prior.target !== target) {
        throw new Error(
          `locked pnpm installation resolves ${key} to both ${prior.target} and ${target}`,
        );
      }
      edges.set(key, { parent, parentName: manifest.name, name, target });
    }
  }
  for (const [name, tarball] of tarballs) {
    const source = releasePackages.get(name);
    if (!source) throw new Error(`no workspace importer for ${name}`);
    const manifest = JSON.parse((await readPackedManifest(tarball)).toString('utf8'));
    if (manifest.name !== name)
      throw new Error(`candidate tarball for ${name} contains ${manifest.name}`);
    const id = `${name}@${manifest.version}`;
    packages.set(id, { name, archive: tarball });
    direct.push(id);
    await visitManifest(manifest, resolve(root, dirname(source)), id);
  }
  for (const specifier of frameworks) {
    const divider = specifier.lastIndexOf('@');
    direct.push(
      await visit(specifier.slice(0, divider), importer, { exact: specifier.slice(divider + 1) }),
    );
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
  for (const [selector, { parent, parentName, name, target }] of graph.edges) {
    if (names[name].length === 1) continue;
    pnpm[selector] = files.get(target);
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
  frameworks = [],
  importer = workspaceRoot,
  repositoryRoot = workspaceRoot,
  cacheDirectory = join(root, '.cache'),
  npmCache = join(cacheDirectory, 'npm'),
  timeout = 180_000,
}) {
  const graph = await lockedDependencies(
    tarballs,
    frameworks,
    importer,
    await realpath(repositoryRoot),
  );
  const archiveDirectory = join(root, 'tarballs');
  const config = join(root, '.npmrc');
  const globalConfig = join(root, '.npmrc-global');
  const pnpmStore = join(cacheDirectory, 'pnpm-store');
  const env = {
    HOME: root,
    PATH: process.env.PATH,
    LC_ALL: 'C',
    COREPACK_ENABLE_NETWORK: '0',
    COREPACK_HOME: process.env.COREPACK_HOME ?? join(cacheDirectory, 'corepack'),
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
    try {
      return (await execFileAsync(tool, args, { cwd: root, env, timeout })).stdout;
    } catch (error) {
      throw new Error(
        `offline consumer ${tool} ${args[0]} failed: ${error.stderr || error.stdout || error.message}`,
        { cause: error },
      );
    }
  }
  const files = new Map();
  for (const [id, { archive }] of graph.packages) {
    if (archive === undefined) continue;
    const destination = join(archiveDirectory, basename(archive));
    await copyFile(archive, destination);
    files.set(id, destination);
  }
  const directories = [...graph.packages.values()]
    .map(({ directory }) => directory)
    .filter(Boolean);
  if (directories.length > 0) {
    const output = await run('npm', [
      'pack',
      '--json',
      '--ignore-scripts',
      '--offline',
      '--pack-destination',
      archiveDirectory,
      ...directories,
    ]);
    for (const { name, version, filename } of JSON.parse(output)) {
      files.set(`${name}@${version}`, join(archiveDirectory, basename(filename)));
    }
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
      await run('npm', ['cache', 'add', '--offline', ...tarballs.values(), ...files.values()]);
      await run('npm', ['install', '--package-lock-only', '--offline', '--ignore-scripts']);
      await run('npm', ['ci', '--offline', '--ignore-scripts']);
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
      await run('pnpm', ['install', '--frozen-lockfile', '--offline', '--ignore-scripts']);
    }
  }
}
