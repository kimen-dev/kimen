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
    const componentDirectory = `${directory}/components/`;
    const paths = git('ls-tree', '-r', '--name-only', tag, '--', componentDirectory)
      .split('\n')
      .filter((path) => path.endsWith('.json'));
    const componentSymbols = paths.length
      ? readComponentSymbols(root, tag, paths, componentDirectory)
      : {};
    return { elements, componentSymbols };
  }

  const { elements, componentSymbols } = readRelease(latestTag);
  const releasedNamespaces = {};
  for (const [entry, module] of Object.entries(elements.modules ?? {})) {
    const interfaces = Object.entries(module.symbols ?? {}).filter(([, symbol]) =>
      /^(?:export )?(?:declare )?interface\s/u.test(symbol.signature),
    );
    if (interfaces.length) releasedNamespaces[entry] = Object.fromEntries(interfaces);
  }
  for (const entry of ['./loader', './components']) {
    const { Components, JSX } = elements.modules?.[entry]?.symbols ?? {};
    if (!Components?.signature || !JSX?.signature) {
      throw new Error(
        `The elements API snapshot at ${latestTag} is missing the ${entry} namespaces`,
      );
    }
    releasedNamespaces[entry] = { ...releasedNamespaces[entry], Components, JSX };
  }
  Object.assign(releasedNamespaces, componentSymbols);
  releasedNamespaces['.'] = elements.modules?.['.']?.symbols ?? {};
  const releases = new Map();
  function previousPublishedSignature(subpath, symbol) {
    const current = releasedNamespaces[subpath]?.[symbol];
    if (!current) return undefined;
    for (const tag of olderTags) {
      if (!releases.has(tag)) {
        const published = git('ls-tree', tag, '--', snapshot).length > 0;
        releases.set(tag, published ? readRelease(tag) : undefined);
      }
      const release = releases.get(tag);
      const previous =
        release?.componentSymbols[subpath]?.[symbol] ??
        release?.elements.modules?.[subpath]?.symbols?.[symbol];
      if (!isDeepStrictEqual(previous, current)) return previous;
    }
    return undefined;
  }
  return { releasedNamespaces, previousPublishedSignature };
}

function readComponentSymbols(root, tag, paths, directory) {
  const output = execFileSync('git', ['cat-file', '--batch'], {
    cwd: root,
    input: paths.map((path) => `${tag}:${path}\n`).join(''),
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
