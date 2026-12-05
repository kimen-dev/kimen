import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createPublicApiSnapshot } from './public-api.mjs';
import { assemblePublicApiSnapshot } from './public-api-storage.mjs';

const workspace = fileURLToPath(new URL('../../', import.meta.url));
const elements = '@kimen/elements';
const animation = '@kimen/animation';
const elementsDirectory = 'packages/elements/generated/public-api';
const animationDirectory = 'packages/animation/generated/public-api';
const flatSnapshotPath = 'packages/elements/generated/public-api.json';
const publicationMarkerScript = 'scripts/release/record-publication.mjs';

function publishedReleases(git) {
  const refs = git(
    'for-each-ref',
    '--format=%(refname)',
    'refs/remotes/origin/main',
    'refs/heads/main',
  );
  const main = ['refs/remotes/origin/main', 'refs/heads/main'].find((name) =>
    refs.split('\n').includes(name),
  );
  if (!main) throw new Error('Public API comparison requires a protected main ref');

  const tags = (prefix) =>
    git(
      'for-each-ref',
      `--merged=${main}`,
      '--sort=-version:refname',
      '--format=%(refname)',
      `refs/tags/${prefix}v*`,
    ).split('\n');
  const confirmed = tags('published/').filter((ref) =>
    /^refs\/tags\/published\/v\d+\.\d+\.\d+$/u.test(ref),
  );
  const stable = tags('');

  const marked = new Set(confirmed.map((ref) => ref.replaceAll('/published/', '/')));
  return {
    *[Symbol.iterator]() {
      yield* confirmed;
      // Earlier releases used the stable tag as evidence. Candidates with
      // the new publisher must earn their publication marker.
      for (const ref of stable) {
        if (
          /^refs\/tags\/v\d+\.\d+\.\d+$/u.test(ref) &&
          !marked.has(ref) &&
          !git('ls-tree', ref, '--', publicationMarkerScript)
        ) {
          yield ref;
        }
      }
    },
  };
}

function readReleaseFiles(root, tag, paths, execute) {
  const output = execute('git', ['cat-file', '--batch'], {
    cwd: root,
    input: paths.map((path) => `${tag}:${path}\n`).join(''),
    maxBuffer: 32 * 1024 * 1024,
  });
  const files = new Map();
  let offset = 0;
  for (const path of paths) {
    const headerEnd = output.indexOf(10, offset);
    const header = /^\w+ blob (\d+)$/u.exec(output.toString('utf8', offset, headerEnd));
    if (!header) throw new Error(`The API snapshot at ${tag} is missing ${path}`);
    const start = headerEnd + 1;
    const end = start + Number(header[1]);
    files.set(path, JSON.parse(output.toString('utf8', start, end)));
    offset = end + 1;
  }
  return files;
}

function packageSnapshot(files, directory, name) {
  const index = files.get(`${directory}/index.json`);
  if (!index) throw new Error(`The published API snapshot is missing the index for ${name}`);
  const prefix = `${directory}/components/`;
  const shards = [];
  for (const [path, value] of files) {
    if (path.startsWith(prefix)) shards.push([path.slice(prefix.length, -'.json'.length), value]);
  }
  return assemblePublicApiSnapshot(index, shards, name);
}

function assembleSnapshot(files) {
  const snapshot = packageSnapshot(files, elementsDirectory, elements);
  if (!files.has(`${animationDirectory}/index.json`)) return snapshot;
  const { surface } = packageSnapshot(files, animationDirectory, animation);
  return createPublicApiSnapshot({
    ...snapshot.surface,
    packages: { ...snapshot.surface.packages, [animation]: surface.packages[animation] },
  });
}

/** Load the exact pre-merge candidate recorded by its branch tip. */
export function readPublicApiSnapshotAtRef(ref, root = workspace, execute = execFileSync) {
  const git = (...args) => execute('git', args, { cwd: root, encoding: 'utf8' });
  const commit = git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`).trim();
  const paths = git(
    'ls-tree',
    '-r',
    '-z',
    '--name-only',
    commit,
    '--',
    flatSnapshotPath,
    elementsDirectory,
    animationDirectory,
  )
    .split('\0')
    .filter(Boolean);
  const files = readReleaseFiles(root, commit, paths, execute);
  if (!files.has(`${elementsDirectory}/index.json`) && files.has(flatSnapshotPath)) {
    return files.get(flatSnapshotPath);
  }
  return assembleSnapshot(files);
}

function readRelease(git, readFiles, tag, { historical = false } = {}) {
  const paths = git(
    'ls-tree',
    '-r',
    '-z',
    '--name-only',
    tag,
    '--',
    elementsDirectory,
    animationDirectory,
    ...(historical ? [] : ['changes/api/']),
  )
    .split('\0')
    .filter(
      (path) =>
        path.startsWith(`${elementsDirectory}/`) ||
        path.startsWith(`${animationDirectory}/`) ||
        /^changes\/api\/[^/]+\.json$/u.test(path),
    );
  if (
    historical &&
    !tag.startsWith('refs/tags/published/') &&
    !paths.includes(`${elementsDirectory}/index.json`)
  ) {
    return undefined;
  }
  const files = readFiles(tag, paths);
  const baseline = assembleSnapshot(files);
  const version = tag.slice(tag.lastIndexOf('/') + 2);
  if (baseline.surface.packages[elements].version !== version) {
    throw new Error(`The Elements API snapshot at ${tag} does not match release ${version}`);
  }

  const animationVersion = baseline.surface.packages[animation]?.version;
  if (files.has(`${animationDirectory}/index.json`) && animationVersion !== version) {
    throw new Error(`The Animation API snapshot at ${tag} does not match release ${version}`);
  }
  const publishedDeclarations = [...files]
    .filter(([path]) => path.startsWith('changes/api/'))
    .map(([, record]) => record);
  return {
    baseline,
    publishedDeclarations,
  };
}

/** Load the latest complete API snapshot and make earlier verified releases available on demand. */
export function readPublishedApiRelease(root = workspace, execute = execFileSync) {
  const git = (...args) =>
    execute('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const readFiles = (tag, paths) => readReleaseFiles(root, tag, paths, execute);
  const releases = publishedReleases(git);
  const [tag] = releases;
  if (!tag) throw new Error('Public API comparison requires a stable release on protected main');
  return {
    ...readRelease(git, readFiles, tag),
    previousPublications: {
      *[Symbol.iterator]() {
        for (const previous of releases) {
          if (previous === tag) continue;
          const release = readRelease(git, readFiles, previous, { historical: true });
          if (release) yield release.baseline;
        }
      },
    },
  };
}

export function readPublishedElementsNamespaces(root = workspace) {
  const { baseline } = readPublishedApiRelease(root);
  return Object.fromEntries(
    Object.entries(baseline.surface.packages[elements].modules ?? {}).map(([path, module]) => [
      path,
      module.symbols,
    ]),
  );
}
