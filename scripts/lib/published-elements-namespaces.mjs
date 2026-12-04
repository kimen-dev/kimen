import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const workspace = fileURLToPath(new URL('../../', import.meta.url));
const snapshot = 'packages/elements/generated/public-api/index.json';

/** Read the Elements signatures used to classify changes against the newest stable release. */
export function readPublishedElementsNamespaces(root = workspace) {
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

  const tag = git(
    'for-each-ref',
    `--merged=${main}`,
    '--sort=-version:refname',
    '--format=%(refname)',
    'refs/tags/v*',
  )
    .trim()
    .split('\n')
    .find((ref) => /^refs\/tags\/v\d+\.\d+\.\d+$/u.test(ref));
  if (!tag) throw new Error('Public API comparison requires a stable release on protected main');

  const version = tag.slice('refs/tags/v'.length);
  const elements = JSON.parse(git('show', `${tag}:${snapshot}`)).surface?.packages?.[
    '@kimen/elements'
  ];
  if (elements?.version !== version) {
    throw new Error(`The elements API snapshot at ${tag} does not match release ${version}`);
  }
  const published = {};
  for (const [entry, module] of Object.entries(elements.modules ?? {})) {
    const interfaces = Object.entries(module.symbols ?? {}).filter(([, symbol]) =>
      /^(?:export )?(?:declare )?interface\s/u.test(symbol.signature),
    );
    if (interfaces.length) published[entry] = Object.fromEntries(interfaces);
  }
  for (const entry of ['./loader', './components']) {
    const { Components, JSX } = elements.modules?.[entry]?.symbols ?? {};
    if (!Components?.signature || !JSX?.signature) {
      throw new Error(`The elements API snapshot at ${tag} is missing the ${entry} namespaces`);
    }
    published[entry] = { ...published[entry], Components, JSX };
  }
  const rootClasses = Object.entries(elements.modules?.['.']?.symbols ?? {}).filter(
    ([name, symbol]) =>
      Object.hasOwn(elements.rootSymbols ?? {}, name) &&
      symbol.signature.startsWith('export declare class '),
  );
  return { ...published, '.': { ...published['.'], ...Object.fromEntries(rootClasses) } };
}
