// The lazy loader as an application bundles it, at release (the consumer
// contract, scripts/consumer-contract.mjs, runs this in every engine).
//
// Bundle the installed loader with esbuild and Vite, then serve each build
// to a browser that can fetch only its own output. A one-button page must
// render that button from its own chunk and leave other component chunks idle.
import { mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  consumerBrowserLaunchOptions,
  loadElementsPlaywright,
} from './lib/elements-playwright.mjs';

export { loadElementsPlaywright as loadPlaywright };

const repositoryRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const origin = 'https://loader.kimen.invalid';

export const LOADER_BUNDLERS = Object.freeze(['esbuild', 'vite']);

const LOADER_IMPORT = "import { defineCustomElements } from '@kimen/elements/loader';";
const CREATE_BUTTON = `const button = document.createElement('ki-button');
button.textContent = 'Continue';
document.body.append(button);`;

export const LOADER_APPLICATION = `${LOADER_IMPORT}

defineCustomElements();
${CREATE_BUTTON}
`;

export const LOADER_PROBE_APPLICATION = `${LOADER_IMPORT}
await defineCustomElements();
globalThis.kimenMountButton = () => {
${CREATE_BUTTON}
};
`;

// The page of the application and of its esbuild bundle (Vite writes its own).
export const LOADER_PAGE = [
  '<!doctype html>',
  '<html lang="en">',
  '<head><meta charset="utf-8"><title>Kimen loader</title></head>',
  '<body><script type="module" src="./main.js"></script></body>',
  '</html>',
  '',
].join('\n');

const COMPONENT_MODULE =
  /^(?:loader\/register|dist(?:\/components)?)\/(ki-[a-z][a-z0-9]*(?:-[a-z0-9]+)*)\.js$/u;
const BUTTON_MODULE = /^dist(?:\/components)?\/(ki-button2?)\.js$/u;

async function physicalPath(path) {
  if (path.includes('\0')) return null;
  return realpath(path).catch((error) => {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
    throw error;
  });
}

function subpathWithin(root, file) {
  const path = relative(root, file);
  if (!path || path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) return null;
  return path.split(sep).join('/');
}

async function classifyOutputs(raw, application, directory, consumerDirectory) {
  if (raw.size === 0) return new Map();
  const packageRoot = await realpath(join(consumerDirectory, 'node_modules/@kimen/elements'));
  const manifest = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));
  if (manifest.name !== '@kimen/elements')
    fail(`unexpected Elements package identity ${manifest.name}`);
  const applicationEntry = await realpath(join(application, 'main.js'));
  return new Map(
    await Promise.all(
      [...raw].map(async ([file, chunk]) => {
        const output = subpathWithin(directory, await realpath(file));
        if (output === null) fail(`output escapes the bundle: ${file}`);
        const paths = await Promise.all(
          chunk.inputs.map((id) => physicalPath(resolve(application, id))),
        );
        const modules = paths.flatMap((path) => {
          const subpath = path === null ? null : subpathWithin(packageRoot, path);
          return subpath === null ? [] : [subpath];
        });
        const imports = await Promise.all(chunk.staticImports.map(physicalPath));
        return [
          output,
          {
            components: modules.flatMap((subpath) => COMPONENT_MODULE.exec(subpath)?.[1] ?? []),
            buttonModules: modules.flatMap((subpath) => BUTTON_MODULE.exec(subpath)?.[1] ?? []),
            staticImports: imports.flatMap((path) =>
              path === null ? [] : (subpathWithin(directory, path) ?? []),
            ),
            entry:
              chunk.entryPoint !== undefined &&
              (await physicalPath(chunk.entryPoint)) === applicationEntry,
          },
        ];
      }),
    ),
  );
}

function startupChunks(outputs, observed = []) {
  const seen = new Set();
  function visit(path) {
    if (seen.has(path) || !outputs.has(path)) return;
    seen.add(path);
    for (const dependency of outputs.get(path).staticImports) visit(dependency);
  }
  for (const [path, { entry }] of outputs) {
    if (entry) visit(path);
  }
  for (const path of observed) visit(path);
  return seen;
}

function fail(message) {
  throw new Error(`consumer-loader: ${message}`);
}

/** The workspace's own esbuild and Vite, as the release harness installs them. */
export function workspaceBundlers(root = repositoryRoot) {
  const fromRoot = createRequire(join(root, 'package.json'));
  return {
    esbuild: async () => createRequire(join(root, 'packages/mcp-server/package.json'))('esbuild'),
    // Vite is the one vitest runs on.
    vite: async () => {
      const fromVitest = createRequire(fromRoot.resolve('vitest/package.json'));
      return import(pathToFileURL(fromVitest.resolve('vite')).href);
    },
  };
}

const builders = {
  async esbuild(esbuild, application, output) {
    const { metafile } = await esbuild.build({
      absWorkingDir: application,
      bundle: true,
      entryPoints: ['main.js'],
      format: 'esm',
      logLevel: 'silent',
      metafile: true,
      minify: true,
      outdir: output,
      platform: 'browser',
      splitting: true,
      target: 'es2022',
    });
    await writeFile(join(output, 'index.html'), LOADER_PAGE);
    return new Map(
      Object.entries(metafile.outputs).map(([path, chunk]) => [
        resolve(application, path),
        {
          inputs: Object.keys(chunk.inputs).filter(
            (input) => chunk.inputs[input].bytesInOutput > 0,
          ),
          staticImports: chunk.imports
            .filter(({ external, kind }) => !external && kind === 'import-statement')
            .map(({ path: dependency }) => resolve(application, dependency)),
          entryPoint:
            chunk.entryPoint === undefined ? undefined : resolve(application, chunk.entryPoint),
        },
      ]),
    );
  },
  async vite(vite, application, output) {
    const outputs = new Map();
    await vite.build({
      build: { emptyOutDir: true, outDir: output },
      cacheDir: join(application, '.vite'),
      configFile: false,
      envDir: false,
      logLevel: 'silent',
      plugins: [
        {
          name: 'kimen-consumer-component-modules',
          generateBundle(_options, bundle) {
            for (const [file, chunk] of Object.entries(bundle)) {
              if (chunk.type !== 'chunk') continue;
              outputs.set(join(output, file), {
                inputs: Object.keys(chunk.modules).filter(
                  (id) => chunk.modules[id].renderedLength > 0,
                ),
                staticImports: chunk.imports.map((dependency) => resolve(output, dependency)),
                entryPoint: chunk.isEntry ? join(application, 'main.js') : undefined,
              });
            }
          },
        },
      ],
      root: application,
    });
    return outputs;
  },
};

/**
 * Writes the loader application into `consumerDirectory`, an installed
 * consumer, and bundles it with each of `LOADER_BUNDLERS`. Returns where each
 * bundle was written.
 */
export async function bundleLoaderApplications(
  {
    consumerDirectory,
    name = 'loader-application',
    source = LOADER_PROBE_APPLICATION,
    onBuildFailure,
  },
  { bundlers = workspaceBundlers() } = {},
) {
  const application = join(consumerDirectory, name);
  await mkdir(application, { recursive: true });
  await Promise.all([
    writeFile(join(application, 'main.js'), source),
    writeFile(join(application, 'index.html'), LOADER_PAGE),
  ]);
  const bundles = [];
  const failures = new Map();
  for (const bundler of LOADER_BUNDLERS) {
    const output = join(application, 'dist', bundler);
    try {
      await mkdir(output, { recursive: true });
      const raw = await builders[bundler](await bundlers[bundler](), application, output);
      const directory = await realpath(output);
      const outputs = await classifyOutputs(raw, application, directory, consumerDirectory);
      bundles.push({ bundler, directory, outputs });
    } catch (error) {
      failures.set(bundler, `${bundler} could not bundle @kimen/elements/loader: ${error.message}`);
    }
  }
  if (onBuildFailure) {
    for (const [bundler, failure] of failures) onBuildFailure(failure, bundler);
  } else if (failures.size > 0) fail([...failures.values()].join('\n'));
  return bundles;
}

const CONTENT_TYPES = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.woff2', 'font/woff2'],
]);

/**
 * The file of `directory` that `url` names on the loader origin, or null.
 * Only a regular file inside the directory is served; a query, a fragment or
 * a path that leaves the directory is refused.
 */
export async function bundleFile(directory, url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.origin !== origin || parsed.search !== '' || parsed.hash !== '') return null;
  let path;
  try {
    path = decodeURIComponent(parsed.pathname);
  } catch {
    return null;
  }
  const root = await physicalPath(directory);
  if (root === null) return null;
  const real = await physicalPath(resolve(root, `.${path === '/' ? '/index.html' : path}`));
  if (real === null || subpathWithin(root, real) === null || !CONTENT_TYPES.has(extname(real))) {
    return null;
  }
  return (await stat(real, { throwIfNoEntry: false }))?.isFile() ? real : null;
}

function buttonImplementationChunks(outputs) {
  // Stencil emits ki-button.js as a facade when the implementation lives
  // in ki-button2.js. The standalone layout can keep both in ki-button.js.
  const implementation = [...outputs.values()].some(({ buttonModules }) =>
    buttonModules.includes('ki-button2'),
  )
    ? 'ki-button2'
    : 'ki-button';
  return [...outputs].flatMap(([file, { buttonModules }]) =>
    buttonModules.includes(implementation) ? [file] : [],
  );
}

/** The evidence of one bundle; refuses anything short of a rendered button loaded from its chunk. */
export function loaderBundleEvidence({
  bundler,
  engine,
  observation,
  requested,
  startupRequested,
  blocked,
  errors,
  outputs,
}) {
  const startup = startupChunks(outputs);
  const otherComponentsIn = (path) =>
    (outputs.get(path)?.components ?? []).filter(
      (name) => name !== 'ki-button' && name !== 'ki-button2',
    );
  const otherComponentChunks = requested.filter(
    (path) => !startup.has(path) && otherComponentsIn(path).length > 0,
  );
  const otherComponents = [...new Set(requested.flatMap(otherComponentsIn))].sort();
  const implementationChunks = buttonImplementationChunks(outputs);
  if (!Array.isArray(startupRequested)) fail(`the ${bundler} bundle has no startup observations`);
  const startupReachable = startupChunks(outputs, startupRequested);
  const startupImplementation = implementationChunks.filter((file) => startupReachable.has(file));
  const evidence = {
    bundler,
    engine,
    componentChunkLoaded: implementationChunks.some((file) => requested.includes(file)),
    shadowButtonRendered: observation.shadowButtonRendered === true,
    hydrated: observation.hydrated === true,
    startupPageEmpty: observation.startupPageEmpty === true,
    startupImplementationRequested: startupImplementation.length > 0,
    blockedRequests: [...blocked],
    pageErrors: [...errors],
  };
  if (
    !evidence.componentChunkLoaded ||
    startup.size === 0 ||
    observation.startupPageEmpty !== true ||
    startupImplementation.length > 0 ||
    !evidence.shadowButtonRendered ||
    !evidence.hydrated ||
    otherComponentChunks.length > 0 ||
    otherComponents.length > 0 ||
    evidence.blockedRequests.length > 0 ||
    evidence.pageErrors.length > 0
  ) {
    fail(
      `the ${bundler} bundle did not render ki-button from its chunk: ${JSON.stringify({ ...evidence, otherComponentChunks, otherComponents, startupImplementation, startupPageEmpty: observation.startupPageEmpty === true })}`,
    );
  }
  return evidence;
}

function trackStartupCallbacks() {
  const timeouts = new Map();
  const idleCallbacks = new Set();
  const schedule = globalThis.setTimeout;
  const cancel = globalThis.clearTimeout;
  globalThis.setTimeout = (callback, milliseconds, ...args) => {
    if (typeof callback !== 'function') throw new TypeError('Expected a loader timer callback');
    const handle = schedule(() => {
      timeouts.delete(handle);
      callback(...args);
    }, milliseconds);
    timeouts.set(handle, Date.now() + Math.max(0, Number(milliseconds) || 0));
    return handle;
  };
  globalThis.clearTimeout = (handle) => {
    timeouts.delete(handle);
    cancel(handle);
  };
  if (typeof globalThis.requestIdleCallback === 'function') {
    const scheduleIdle = globalThis.requestIdleCallback;
    const cancelIdle = globalThis.cancelIdleCallback;
    globalThis.requestIdleCallback = (callback, options) => {
      const handle = scheduleIdle((deadline) => {
        idleCallbacks.delete(handle);
        callback(deadline);
      }, options);
      idleCallbacks.add(handle);
      return handle;
    };
    globalThis.cancelIdleCallback = (handle) => {
      idleCallbacks.delete(handle);
      cancelIdle(handle);
    };
  }
  globalThis.kimenStartupDelay = () =>
    Math.max(
      idleCallbacks.size ? 50 : 0,
      ...[...timeouts.values()].map((deadline) => Math.max(1, deadline - Date.now())),
    );
}

async function settleStartup(tab, network, timeout) {
  const deadline = performance.now() + timeout;
  while (performance.now() < deadline) {
    const { empty, delay: scheduled } = await tab.evaluate(
      () => ({
        empty: globalThis.document.querySelector('ki-button') === null,
        delay: globalThis.kimenStartupDelay(),
      }),
      'startup',
    );
    if (!empty) return false;
    if (scheduled > 0) {
      await tab.clock.fastForward(Math.min(2_147_483_647, scheduled + 1));
    } else if (network.pending.size === 0 && performance.now() - network.lastRequest >= 50) {
      return true;
    } else {
      await delay(50);
    }
  }
  fail('startup callbacks or requests did not settle with an empty page');
}

/**
 * Opens each bundle in `engine`, served alone at the root of its own origin,
 * and returns the evidence that it rendered ki-button from the component's
 * chunk without any request outside the bundle.
 */
export async function runLoaderBundleSmoke(
  { bundles, engine, allowPartial = false },
  { playwright = loadElementsPlaywright(), timeout = 30_000 } = {},
) {
  const names = bundles.map(({ bundler }) => bundler);
  const expected = allowPartial
    ? LOADER_BUNDLERS.filter((name) => names.includes(name))
    : LOADER_BUNDLERS;
  if (!names.length || names.join() !== expected.join()) {
    fail(`expected one bundle from each of ${LOADER_BUNDLERS.join(', ')}`);
  }
  let browser;
  try {
    browser = await playwright[engine].launch(consumerBrowserLaunchOptions(engine));
  } catch (error) {
    fail(`${engine} could not launch from PLAYWRIGHT_BROWSERS_PATH: ${error.message}`);
  }
  try {
    const evidence = [];
    const failures = [];
    for (const { bundler, directory, outputs } of bundles) {
      let context;
      try {
        context = await browser.newContext({ serviceWorkers: 'block' });
        const requested = [];
        const startupRequested = [];
        let mounted = false;
        const network = { pending: new Set(), lastRequest: performance.now() };
        context.on('request', (request) => {
          network.pending.add(request);
          network.lastRequest = performance.now();
        });
        for (const event of ['requestfinished', 'requestfailed']) {
          context.on(event, (request) => {
            network.pending.delete(request);
            network.lastRequest = performance.now();
          });
        }
        const blocked = new Set();
        const errors = [];
        await context.routeWebSocket(/.*/u, async (webSocket) => {
          blocked.add(webSocket.url());
          await webSocket.close({ code: 1008, reason: 'the loader check blocks browser egress' });
        });
        await context.route('**/*', async (route) => {
          const url = route.request().url();
          const file = await bundleFile(directory, url);
          if (file === null) {
            blocked.add(url);
            await route.abort('blockedbyclient');
            return;
          }
          const output = relative(directory, file).split(sep).join('/');
          requested.push(output);
          if (!mounted) startupRequested.push(output);
          const html = output === 'index.html';
          const body = html
            ? (await readFile(file, 'utf8')).replaceAll(
                '<head>',
                `<head><script>(${trackStartupCallbacks})()</script>`,
              )
            : await readFile(file);
          await route.fulfill({
            body,
            contentType: CONTENT_TYPES.get(extname(file)),
            status: 200,
          });
        });
        const tab = await context.newPage();
        await tab.clock.install();
        tab.on('pageerror', (error) => errors.push(error.message));
        tab.on('console', (message) => {
          if (message.type() === 'error') errors.push(message.text());
        });
        await tab.goto(`${origin}/`, { waitUntil: 'load', timeout });
        await tab.waitForFunction(() => typeof globalThis.kimenMountButton === 'function', null, {
          timeout,
        });
        const startupPageEmpty = await settleStartup(tab, network, timeout);
        const startup = startupChunks(outputs, startupRequested);
        if (
          !startupPageEmpty ||
          buttonImplementationChunks(outputs).some((file) => startup.has(file))
        ) {
          loaderBundleEvidence({
            bundler,
            engine,
            observation: { startupPageEmpty },
            requested,
            startupRequested,
            blocked,
            errors,
            outputs,
          });
        }
        mounted = true;
        await tab.evaluate(() => globalThis.kimenMountButton());
        await tab
          .waitForFunction(
            () =>
              globalThis.document.querySelector('ki-button')?.shadowRoot?.querySelector('button') !=
              null,
            null,
            { timeout },
          )
          .catch(() => undefined);
        const observation = await tab.evaluate(() => {
          const host = globalThis.document.querySelector('ki-button');
          return {
            hydrated: host?.classList.contains('hydrated') ?? false,
            shadowButtonRendered: host?.shadowRoot?.querySelector('button') != null,
          };
        });
        evidence.push(
          loaderBundleEvidence({
            bundler,
            engine,
            observation: { ...observation, startupPageEmpty },
            requested,
            startupRequested,
            blocked,
            errors,
            outputs,
          }),
        );
      } catch (error) {
        failures.push(`${bundler}: ${error.message}`);
      } finally {
        await context?.close();
      }
    }
    if (failures.length > 0) throw new Error(failures.join('\n'));
    return evidence;
  } finally {
    await browser.close();
  }
}
