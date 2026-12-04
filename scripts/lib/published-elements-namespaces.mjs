import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';

const workspace = fileURLToPath(new URL('../../', import.meta.url));
const directory = 'packages/elements/generated/public-api';
const snapshot = `${directory}/index.json`;

export function readPublishedElementsNamespaces(root = workspace) {
  return readPublishedElementsSignatures(root).releasedNamespaces;
}

/** Read the stable release reference and look up its predecessor on protected main. */
export function readPublishedElementsSignatures(root = workspace) {
  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const refs = git(
    'for-each-ref',
    '--format=%(refname)',
    'refs/remotes/origin/main',
    'refs/heads/main',
  )
    .trim()
    .split('\n');
  const main = ['refs/remotes/origin/main', 'refs/heads/main'].find((name) => refs.includes(name));
  if (!main) throw new Error('Public API comparison requires a protected main ref');

  const [latestTag, ...olderTags] = git(
    'for-each-ref',
    `--merged=${main}`,
    '--sort=-version:refname',
    '--format=%(refname)',
    'refs/tags/v*',
  )
    .trim()
    .split('\n')
    .filter((ref) => /^refs\/tags\/v\d+\.\d+\.\d+$/u.test(ref));
  if (!latestTag)
    throw new Error('Public API comparison requires a stable release on protected main');

  function readRelease(tag) {
    const version = tag.slice('refs/tags/v'.length);
    const elements = JSON.parse(git('show', `${tag}:${snapshot}`)).surface?.packages?.[
      '@kimen/elements'
    ];
    if (elements?.version !== version) {
      throw new Error(`The elements API snapshot at ${tag} does not match release ${version}`);
    }
    return elements;
  }

  const releases = new Map();
  function symbolsAt(tag) {
    if (!releases.has(tag)) {
      const elements = readRelease(tag);
      const componentDirectory = `${directory}/components/`;
      const paths = git('ls-tree', '-r', '--name-only', tag, '--', componentDirectory)
        .split('\n')
        .filter((path) => path.endsWith('.json'));
      const modules = Object.fromEntries(
        Object.entries(elements.modules ?? {}).map(([subpath, module]) => [
          subpath,
          module.symbols,
        ]),
      );
      Object.assign(modules, readComponentSymbols(root, tag, paths, componentDirectory));
      releases.set(tag, modules);
    }
    return releases.get(tag);
  }

  const releasedNamespaces = symbolsAt(latestTag);
  function previousPublishedSignature(subpath, symbol) {
    const current = releasedNamespaces[subpath]?.[symbol];
    if (!current) return undefined;
    for (const tag of olderTags) {
      if (!releases.has(tag) && !git('ls-tree', tag, '--', snapshot)) return undefined;
      const previous = symbolsAt(tag)[subpath]?.[symbol];
      if (!isDeepStrictEqual(previous, current)) return previous;
    }
    return undefined;
  }
  return { releasedNamespaces, previousPublishedSignature };
}

function readComponentSymbols(root, tag, paths, directory) {
  if (!paths.length) return {};
  const output = execFileSync('git', ['cat-file', '--batch'], {
    cwd: root,
    input: paths
      .map(
        (path) => `${tag}:${path}
`,
      )
      .join(''),
    maxBuffer: 32 * 1024 * 1024,
  });
  const published = {};
  let offset = 0;
  for (const path of paths) {
    const headerEnd = output.indexOf(10, offset);
    const header = /^\w+ blob (\d+)$/u.exec(output.toString('utf8', offset, headerEnd));
    if (!header) throw new Error(`The elements API snapshot at ${tag} is missing ${path}`);
    const start = headerEnd + 1;
    const end = start + Number(header[1]);
    const { modules } = JSON.parse(output.toString('utf8', start, end));
    if (modules?.symbols) {
      published[`./${path.slice(directory.length, -'.json'.length)}`] = modules.symbols;
    }
    offset = end + 1;
  }
  return published;
}
