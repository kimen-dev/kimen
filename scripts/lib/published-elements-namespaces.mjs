import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createPublicApiSnapshot } from './public-api.mjs';
import { assemblePublicApiSnapshot } from './public-api-storage.mjs';

const workspace = fileURLToPath(new URL('../../', import.meta.url));
const elements = '@kimen/elements';
const animation = '@kimen/animation';
const elementsDirectory = 'packages/elements/generated/public-api';
const animationDirectory = 'packages/animation/generated/public-api';
const publicationMarkerScript = 'scripts/release/record-publication.mjs';

function publishedRelease(git) {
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
  const confirmed = tags('published/').find((ref) =>
    /^refs\/tags\/published\/v\d+\.\d+\.\d+$/u.test(ref),
  );
  if (confirmed) return confirmed;

  // Releases predating the marker protocol used their stable tag as evidence.
  // A candidate with the new publisher must earn its marker, including the first one.
  const tag = tags('').find(
    (ref) =>
      /^refs\/tags\/v\d+\.\d+\.\d+$/u.test(ref) &&
      !git('ls-tree', ref, '--', publicationMarkerScript),
  );
  if (!tag) throw new Error('Public API comparison requires a stable release on protected main');
  return tag;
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

/** Load the verified index and shards, with the declarations shipped at the same protected tag. */
export function readPublishedApiRelease(root = workspace, execute = execFileSync) {
  const git = (...args) =>
    execute('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const tag = publishedRelease(git);
  const paths = git(
    'ls-tree',
    '-r',
    '-z',
    '--name-only',
    tag,
    '--',
    elementsDirectory,
    animationDirectory,
    'changes/api/',
  )
    .split('\0')
    .filter(
      (path) =>
        path.startsWith(`${elementsDirectory}/`) ||
        path.startsWith(`${animationDirectory}/`) ||
        /^changes\/api\/[^/]+\.json$/u.test(path),
    );
  const files = readReleaseFiles(root, tag, paths, execute);
  const snapshot = packageSnapshot(files, elementsDirectory, elements);
  const version = tag.slice(tag.lastIndexOf('/') + 2);
  if (snapshot.surface.packages[elements].version !== version) {
    throw new Error(`The Elements API snapshot at ${tag} does not match release ${version}`);
  }

  const packages = { ...snapshot.surface.packages };
  if (files.has(`${animationDirectory}/index.json`)) {
    const published = packageSnapshot(files, animationDirectory, animation);
    packages[animation] = published.surface.packages[animation];
    if (packages[animation].version !== version) {
      throw new Error(`The Animation API snapshot at ${tag} does not match release ${version}`);
    }
  }
  const publishedDeclarations = [...files]
    .filter(([path]) => path.startsWith('changes/api/'))
    .map(([, record]) => record);
  return {
    baseline: createPublicApiSnapshot({ ...snapshot.surface, packages }),
    publishedDeclarations,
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
