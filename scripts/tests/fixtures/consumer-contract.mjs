import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workspaceCorepackHome } from '../../release/consumer-install.mjs';

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));
const consumerContract = join(repositoryRoot, 'scripts/consumer-contract.mjs');
export const fixtureVersion = '9.8.7';

export const elementsModule = `
import{installButton}from'@kimen/elements/runtime';

const buttonStyles = \`
  button {
    background: var(--ki-button-secondary-neutral-rest-bg);
    color: var(--ki-button-secondary-neutral-rest-fg);
  }
\`;

export function defineCustomElement() {
  if (customElements.get('ki-button')) return;
  installButton(buttonStyles);
}
`;

// The shipped ki-button fades its background between states and drops the
// fade under reduced motion; a stand-in that never animates hides whatever
// the contract gets wrong about reading a style that is still changing.
export const animatedElementsModule = elementsModule.replace(
  '    color: var(--ki-button-secondary-neutral-rest-fg);\n  }',
  [
    '    color: var(--ki-button-secondary-neutral-rest-fg);',
    '    transition: background-color 120ms;',
    '  }',
    '  @media (prefers-reduced-motion: reduce) {',
    '    button { transition: none; }',
    '  }',
  ].join('\n'),
);

const elementsRuntime = `
export function installButton(buttonStyles) {
  customElements.define(
    'ki-button',
    class extends HTMLElement {
      connectedCallback() {
        if (this.shadowRoot) return;
        const root = this.attachShadow({ mode: 'open' });
        root.innerHTML = \`<style>\${buttonStyles}</style><button part="button"><slot></slot></button>\`;
        this.classList.add('hydrated');
      }
    },
  );
}
`;

const elementsDeclaration = `export declare function defineCustomElement(): void;\n`;

const watchButton = `
function watchButton() {
  const observer = new MutationObserver(load);
  function load() {
    if (!document.querySelector('ki-button')) return;
    observer.disconnect();
    return import('../dist/ki-button.js').then(({ defineCustomElement }) => defineCustomElement());
  }
  observer.observe(document, { childList: true, subtree: true });
  return load();
}
`;

// Like the shipped loader, this waits for the component to enter the DOM.
const elementsLoader = `${watchButton}
export function defineCustomElements() {
  return watchButton();
}
`;

const eagerButtonLoader = `
import { defineCustomElement } from '../dist/ki-button2.js';
globalThis.installedButtonImplementation = defineCustomElement;
${elementsLoader}
`;

const eagerDynamicButtonLoader = `
void import('../dist/ki-button2.js');
${elementsLoader}
`;

const deferredButtonLoader = `
setTimeout(() => {
  const load = () => void import('../dist/ki-button2.js');
  if (typeof requestIdleCallback === 'function') requestIdleCallback(load);
  else setTimeout(load, 2_000);
}, 9_000);
${elementsLoader}
`;

const intervalButtonLoader = `
const startup = setInterval(() => {
  clearInterval(startup);
  void import('../dist/ki-button2.js');
}, 750);
${elementsLoader}
`;

const startupButtonLoaders = new Map([
  [true, eagerButtonLoader],
  ['dynamic', eagerDynamicButtonLoader],
  ['deferred', deferredButtonLoader],
  ['interval', intervalButtonLoader],
]);

const buttonRegistration = `
import { defineCustomElement as register } from './ki-button2.js';
export function defineCustomElement() {
  register();
}
`;

const eagerDialogLoader = `${watchButton}
export async function defineCustomElements() {
  const dialog = await import('../dist/ki-dialog.js');
  dialog.defineCustomElement();
  return watchButton();
}
`;

const inlineDialogLoader = `${watchButton}
import { defineCustomElement } from '../dist/ki-dialog.js';

export function defineCustomElements() {
  defineCustomElement();
  return watchButton();
}
`;

const dialogLoaders = new Map([
  [true, eagerDialogLoader],
  ['inline', inlineDialogLoader],
]);

const tokensCss = `
:root {
  --ki-button-secondary-neutral-rest-bg: rgb(12, 34, 56);
  --ki-button-secondary-neutral-rest-fg: rgb(250, 251, 252);
}
`;

export function packageJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export async function writeFixtureFile(root, path, contents) {
  const target = join(root, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, contents, 'utf8');
}

function fixtureEnvironment(fixture) {
  return {
    CI: 'true',
    COREPACK_HOME: workspaceCorepackHome(),
    HOME: fixture.home,
    LC_ALL: 'C',
    npm_config_audit: 'false',
    npm_config_cache: fixture.npmCache,
    npm_config_fund: 'false',
    npm_config_offline: 'true',
    PATH: process.env.PATH,
    PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH,
    PNPM_HOME: fixture.pnpmHome,
    XDG_CACHE_HOME: fixture.xdgCache,
  };
}

export function diagnostic(result) {
  return `${result.stdout}\n${result.stderr}`;
}

function packLocalPackage(fixture, packageDirectory) {
  const result = spawnSync(
    'npm',
    [
      'pack',
      packageDirectory,
      '--json',
      '--ignore-scripts',
      '--pack-destination',
      fixture.tarballs,
    ],
    {
      cwd: fixture.root,
      encoding: 'utf8',
      env: fixtureEnvironment(fixture),
    },
  );

  assert.equal(result.status, 0, diagnostic(result));
  const metadata = JSON.parse(result.stdout);
  assert.equal(metadata.length, 1, result.stdout);
  return join(fixture.tarballs, metadata[0].filename);
}

export async function createConsumerFixture(
  t,
  {
    buttonModule = elementsModule,
    guidance,
    importPath = '@kimen/elements/ki-button',
    includeAnchorButton = false,
    includeRegistration = true,
    includeRuntime = true,
    installCommands = null,
    installPackages = ['@kimen/elements', '@kimen/tokens'],
    javascriptSnippet = [
      "const button = document.createElement('ki-button');",
      "button.textContent = 'Continue';",
      'document.body.append(button);',
    ].join('\n'),
    packedLlms = true,
    pageContractStyles = null,
    preloadDialog = false,
    preloadButton = false,
    tokenDependencies,
    tokenStyles = tokensCss,
  } = {},
) {
  const root = await mkdtemp(join(tmpdir(), 'kimen-consumer-contract-'));
  t.after(() => rm(root, { force: true, recursive: true }));

  const fixture = {
    root,
    consumer: join(root, 'consumer'),
    elementsPackage: join(root, 'packages/elements'),
    home: join(root, 'home'),
    llms: join(root, 'llms.txt'),
    npmCache: join(root, 'cache/npm'),
    pnpmHome: join(root, 'pnpm-home'),
    report: join(root, 'consumer-report.json'),
    tarballs: join(root, 'tarballs'),
    tokensPackage: join(root, 'packages/tokens'),
    xdgCache: join(root, 'cache/xdg'),
  };

  const documentedInstallCommands = installCommands ?? [`pnpm add ${installPackages.join(' ')}`];

  const llmsText =
    guidance ??
    [
      '# @kimen/elements fixture',
      '',
      ...documentedInstallCommands.map((command) => `Install with \`${command}\`.`),
      '',
      'Register the component and load the default onmars theme:',
      '',
      '```ts',
      `import { defineCustomElement as defineKiButton } from '${importPath}';`,
      "import '@kimen/tokens/css';",
      ...(pageContractStyles === null ? [] : ["import '@kimen/tokens/css/base';"]),
      '',
      ...(includeRegistration ? ['defineKiButton();'] : []),
      '```',
      '',
      'Create the documented element after registration:',
      '',
      '```javascript',
      javascriptSnippet,
      '```',
      '',
      'The onmars tokens are the default theme.',
      '',
    ].join('\n');

  await Promise.all([
    mkdir(fixture.consumer, { recursive: true }),
    mkdir(fixture.home, { recursive: true }),
    mkdir(fixture.npmCache, { recursive: true }),
    mkdir(fixture.pnpmHome, { recursive: true }),
    mkdir(fixture.tarballs, { recursive: true }),
    mkdir(fixture.xdgCache, { recursive: true }),
    writeFixtureFile(
      fixture.elementsPackage,
      'package.json',
      packageJson({
        name: '@kimen/elements',
        version: fixtureVersion,
        type: 'module',
        files: packedLlms ? ['dist', 'loader', 'llms.txt'] : ['dist', 'loader'],
        exports: {
          './ki-*': {
            types: './dist/ki-*.d.ts',
            import: './dist/ki-*.js',
          },
          './loader': './loader/index.js',
          './runtime': './dist/runtime.js',
        },
      }),
    ),
    writeFixtureFile(
      fixture.elementsPackage,
      'dist/ki-button.js',
      preloadButton ? buttonRegistration : buttonModule,
    ),
    ...(preloadButton
      ? [writeFixtureFile(fixture.elementsPackage, 'dist/ki-button2.js', buttonModule)]
      : []),
    writeFixtureFile(
      fixture.elementsPackage,
      'loader/index.js',
      startupButtonLoaders.get(preloadButton) ?? dialogLoaders.get(preloadDialog) ?? elementsLoader,
    ),
    ...(preloadDialog
      ? [
          writeFixtureFile(
            fixture.elementsPackage,
            'dist/ki-dialog.js',
            "export function defineCustomElement() { customElements.define('ki-dialog', class extends HTMLElement {}); }\n",
          ),
        ]
      : []),
    writeFixtureFile(fixture.elementsPackage, 'dist/ki-button.d.ts', elementsDeclaration),
    ...(includeRuntime
      ? [writeFixtureFile(fixture.elementsPackage, 'dist/runtime.js', elementsRuntime)]
      : []),
    writeFixtureFile(fixture.elementsPackage, 'llms.txt', llmsText),
    writeFixtureFile(fixture.elementsPackage, 'dist/private.js', elementsModule),
    writeFixtureFile(fixture.elementsPackage, 'dist/private.d.ts', elementsDeclaration),
    writeFixtureFile(
      fixture.tokensPackage,
      'package.json',
      packageJson({
        name: '@kimen/tokens',
        version: fixtureVersion,
        type: 'module',
        files: includeAnchorButton ? ['dist', 'css'] : ['dist'],
        dependencies: tokenDependencies,
        exports: {
          './css': './dist/tokens.css',
          './css/core': './dist/tokens.css',
          './css/ki-button': './dist/tokens.css',
          ...(includeAnchorButton
            ? Object.fromEntries(
                ['./css/anchor-button', './css/anchor-button.css'].map((name) => [
                  name,
                  { types: './css/css.d.ts', default: './css/anchor-button.css' },
                ]),
              )
            : {}),
          ...(pageContractStyles === null ? {} : { './css/base': './dist/base.css' }),
        },
      }),
    ),
    writeFixtureFile(fixture.tokensPackage, 'dist/tokens.css', tokenStyles),
    ...(includeAnchorButton
      ? [
          writeFixtureFile(
            fixture.tokensPackage,
            'css/anchor-button.css',
            'a[href][data-ki-button] {}\n',
          ),
          writeFixtureFile(fixture.tokensPackage, 'css/css.d.ts', 'export {};\n'),
        ]
      : []),
    ...(pageContractStyles === null
      ? []
      : [writeFixtureFile(fixture.tokensPackage, 'dist/base.css', pageContractStyles)]),
    writeFile(fixture.llms, llmsText, 'utf8'),
  ]);

  fixture.elementsTarball = packLocalPackage(fixture, fixture.elementsPackage);
  fixture.tokensTarball = packLocalPackage(fixture, fixture.tokensPackage);
  return fixture;
}

// Consumer fixtures use real npm tarballs and exercise the candidate runner
// after its production verifier, which requires all eleven release packages.
export async function packConsumerCandidate(fixture) {
  const packages = [
    { name: '@kimen/elements', file: basename(fixture.elementsTarball) },
    { name: '@kimen/tokens', file: basename(fixture.tokensTarball) },
  ];
  const archivePath = join(fixture.root, 'candidate.tar');
  const tar = spawnSync(
    'tar',
    ['-cf', archivePath, '-C', fixture.tarballs, ...packages.map(({ file }) => file)],
    { encoding: 'utf8' },
  );
  assert.equal(tar.status, 0, tar.stderr);
  const expectedSha256 = createHash('sha256')
    .update(await readFile(archivePath))
    .digest('hex');
  return {
    archivePath,
    expectedSha256,
    cacheDirectory: join(fixture.root, 'packed-consumer-cache'),
    verify: async (options) => {
      assert.equal(options.archivePath, archivePath);
      assert.equal(options.expectedSha256, expectedSha256);
      return { manifest: { packages } };
    },
  };
}

export function runConsumerContract(fixture, environment = {}, check = 'all') {
  return spawnSync(
    process.execPath,
    [
      consumerContract,
      '--check',
      check,
      '--elements-tarball',
      fixture.elementsTarball,
      '--tokens-tarball',
      fixture.tokensTarball,
      '--llms',
      fixture.llms,
      '--consumer-dir',
      fixture.consumer,
      '--cache-dir',
      join(fixture.root, 'cache/consumer-contract'),
      '--report',
      fixture.report,
    ],
    {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: { ...fixtureEnvironment(fixture), ...environment },
    },
  );
}
