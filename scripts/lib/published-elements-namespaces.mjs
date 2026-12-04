import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';

const workspace = fileURLToPath(new URL('../../', import.meta.url));
const snapshot = 'packages/elements/generated/public-api/index.json';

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

  const elements = readRelease(latestTag);
  const namespaces = Object.fromEntries(
    ['./loader', './components'].map((entry) => {
      const { Components, JSX } = elements.modules?.[entry]?.symbols ?? {};
      if (!Components?.signature || !JSX?.signature) {
        throw new Error(
          `The elements API snapshot at ${latestTag} is missing the ${entry} namespaces`,
        );
      }
      return [entry, { Components, JSX }];
    }),
  );
  const classes = Object.entries(elements.modules?.['.']?.symbols ?? {}).filter(
    ([name, symbol]) =>
      Object.hasOwn(elements.rootSymbols ?? {}, name) &&
      symbol.signature.startsWith('export declare class '),
  );
  const releasedNamespaces = { ...namespaces, '.': Object.fromEntries(classes) };
  const releases = new Map();
  function previousPublishedSignature(subpath, symbol) {
    const current = releasedNamespaces[subpath]?.[symbol];
    if (!current) return undefined;
    for (const tag of olderTags) {
      if (!releases.has(tag)) {
        const published = git('ls-tree', tag, '--', snapshot).length > 0;
        releases.set(tag, published ? readRelease(tag) : undefined);
      }
      const previous = releases.get(tag)?.modules?.[subpath]?.symbols?.[symbol];
      if (!isDeepStrictEqual(previous, current)) return previous;
    }
    return undefined;
  }
  return { releasedNamespaces, previousPublishedSignature };
}
