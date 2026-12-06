import { enforcePairedClientBudget } from './ssr-policy.mjs';
import { execFile } from 'node:child_process';
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { createFragment } from '@stencil/core/mock-doc';

import { RUNTIME_CHUNK } from './component-chunk-names.mjs';
import { generateIconModules } from './generate-icons.mjs';
import { PAGES, compressedSizes, measureScript, sizeGateEsbuild } from './page-weight.mjs';
import { SSR_WORKSPACE_ROOT as workspaceRoot, badgeInputHash } from './ssr-fixture-inputs.ts';
import { BADGE_HTML, SSR_ARTIFACT, browserFixtures } from './ssr-fixtures.ts';
import { alert, card, fixtures, input, inputFalse, referenceRoute } from './ssr-markup.mjs';
import { buildReleaseVariants } from './ssr-release-build.mjs';
import { linkShadowStyles } from './ssr-shadow-css.mjs';
import { measureServerModules, renderDeliveredDocument, ssrDocument } from './ssr-measurement.mjs';

const exec = promisify(execFile);
const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const stencilRoot = resolve(require.resolve('@stencil/core/cli'), '../..');
const stencilCli = join(stencilRoot, 'bin/stencil');

const modes = {
  dsd: 'declarative-shadow-dom',
  scoped: 'scoped',
};
const stylePattern = /<style\b[^>]*>([\s\S]*?)<\/style>/giu;

async function buildSandbox(root, hydrate) {
  const elements = join(root, 'packages/elements');
  await mkdir(elements, { recursive: true });
  await Promise.all([
    cp(join(workspaceRoot, 'tsconfig.base.json'), join(root, 'tsconfig.base.json')),
    symlink(join(workspaceRoot, 'node_modules'), join(root, 'node_modules'), 'dir'),
    symlink(join(packageRoot, 'node_modules'), join(elements, 'node_modules'), 'dir'),
    generateIconModules({ output: join(elements, 'icons') }),
    ...[
      'src',
      'scripts',
      'package.json',
      'stencil-env.d.ts',
      'stencil.config.ts',
      'stencil.ssr-probe.config.ts',
      'tsconfig.json',
      'tsconfig.stencil.json',
    ].map((file) => cp(join(packageRoot, file), join(elements, file), { recursive: true })),
  ]);
  try {
    await exec(
      process.execPath,
      [stencilCli, 'build', '--prod', '--config', 'stencil.ssr-probe.config.ts'],
      {
        cwd: elements,
        env: {
          ...process.env,
          KIMEN_SSR_PROBE_ROOT: elements,
          KIMEN_SSR_PROBE_HYDRATE: hydrate ? '1' : '0',
        },
        maxBuffer: 8 * 1024 * 1024,
      },
    );
  } catch (error) {
    throw new Error(
      `Isolated Stencil build failed (hydrate=${hydrate})\n${error.stdout}\n${error.stderr}`,
      {
        cause: error,
      },
    );
  }
  return elements;
}

function document(content) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SSR probe</title></head><body>${content}</body></html>`;
}

function diagnosticMessages(diagnostics) {
  const messages = new Map();
  for (const { level, messageText } of diagnostics) {
    const [summary] = messageText.split('\n', 1);
    const key = JSON.stringify([level, summary]);
    const entry = messages.get(key) ?? { level, messageText: summary, count: 0 };
    entry.count += 1;
    messages.set(key, entry);
  }
  return [...messages.values()];
}

export function requireCleanRender({ html, diagnostics }) {
  if (diagnostics.length > 0) {
    throw new Error(
      `SSR render failed: ${diagnostics.map(({ messageText }) => messageText).join('\n')}`,
    );
  }
  if (!html) throw new Error('SSR render returned no HTML');
  return html;
}

function delta(before, after) {
  return {
    raw: after.raw - before.raw,
    gzip: after.gzip - before.gzip,
    brotli: after.brotli - before.brotli,
  };
}

function comparison(withoutHydrate, withHydrate) {
  return { withoutHydrate, withHydrate, delta: delta(withoutHydrate, withHydrate) };
}

async function render(renderToString, html, mode) {
  const result = await renderToString(html, {
    serializeShadowRoot: modes[mode],
    buildId: 'ssrprobe',
    removeUnusedStyles: false,
  });
  if (!result.html) throw new Error('SSR probe could not measure a response with no HTML');
  return { html: result.html, diagnostics: diagnosticMessages(result.diagnostics) };
}

function requireVisibleStyledTable(html) {
  const fragment = createFragment(html);
  const table = fragment.querySelector('ki-table > table:not([hidden])');
  const css = fragment.querySelector('style[data-ki-ssr-table]')?.textContent ?? '';
  const visible = Boolean(table?.querySelector('tbody > tr'));
  const styled = /border-spacing:\s*0\b/u.test(css);
  if (!visible || !styled)
    throw new Error('SSR release route must include a visible, styled table');
  return { visible, styled };
}

async function measureHtml(hydrate, releaseBuild) {
  const measurements = {};
  for (const [name, markup] of Object.entries({ ...fixtures, referenceRoute })) {
    measurements[name] = {};
    for (const count of name === 'referenceRoute' ? [1] : [1, 20]) {
      const content = markup.repeat(count);
      const plain = releaseBuild ? ssrDocument(content) : document(content);
      const plainBytes = compressedSizes(plain);
      const instance = { plain: plainBytes };
      for (const mode of Object.keys(modes)) {
        const { html, diagnostics } = releaseBuild
          ? await renderDeliveredDocument(hydrate, content, {
              serializeShadowRoot: modes[mode],
              buildId: 'kimen-ssr',
              removeUnusedStyles: false,
            })
          : await render(hydrate.renderToString, plain, mode);
        const bytes = compressedSizes(html);
        const styleBytes = [...html.matchAll(stylePattern)].reduce(
          (sum, match) => sum + Buffer.byteLength(match[1]),
          0,
        );
        instance[mode] = {
          bytes,
          delta: delta(plainBytes, bytes),
          styleBytes,
          diagnostics,
          ...(releaseBuild &&
            name === 'referenceRoute' && { table: requireVisibleStyledTable(html) }),
        };
      }
      measurements[name][count] = instance;
    }
  }
  return measurements;
}

async function probeDiagnostics(renderToString) {
  const cases = {
    badge: {},
    mutationObserver: {},
    scopeSelector: {},
    setCustomValidity: {},
    disabledFalse: {},
  };
  for (const mode of Object.keys(modes)) {
    const status = await render(renderToString, document(BADGE_HTML), mode);
    const cardResult = await render(renderToString, document(card), mode);
    const alertResult = await render(renderToString, document(alert), mode);
    const inputResult = await render(renderToString, document(input), mode);
    const inputFalseResult = await render(renderToString, document(inputFalse), mode);
    const nativeDisabled = ({ html }) => /<input\b[^>]*\sdisabled(?:[\s=>])/iu.test(html);
    const observe = ({ diagnostics }, message) => ({
      observed: diagnostics.some(({ messageText }) => messageText.includes(message)),
      diagnostics,
    });
    cases.badge[mode] = {
      diagnostics: status.diagnostics,
      content: {
        host: status.html.includes('<ki-badge'),
        slottedText:
          mode === 'dsd'
            ? status.html.includes('Ready</ki-badge>') && /<slot\b/u.test(status.html)
            : status.html.includes('Ready</span></ki-badge>'),
        styles: /<style\b/u.test(status.html),
        representation: status.html.includes('shadowrootmode="open"')
          ? 'dsd'
          : status.html.includes('sty-id="sc-ki-badge"')
            ? 'scoped'
            : null,
      },
    };
    cases.mutationObserver[mode] = observe(cardResult, 'MutationObserver');
    cases.scopeSelector[mode] = observe(alertResult, ':scope');
    cases.setCustomValidity[mode] = observe(inputResult, 'setCustomValidity');
    cases.disabledFalse[mode] = {
      absentAttributeDisabled: nativeDisabled(inputResult),
      falseAttributeDisabled: nativeDisabled(inputFalseResult),
      diagnostics: inputFalseResult.diagnostics,
    };
  }
  return cases;
}

async function prepareBrowserFixtures() {
  const inputHash = badgeInputHash(workspaceRoot);
  const { renderToString, tokenStylesheets } = await import('../dist/hydrate/index.mjs');
  const esbuild = sizeGateEsbuild(packageRoot);
  const fixtures = {};
  const shadowAssets = {};
  for (const [name, fixture] of Object.entries(browserFixtures)) {
    const result = await renderToString(fixture.document, {
      serializeShadowRoot: 'shadow' in fixture ? fixture.shadow : modes.dsd,
      removeUnusedStyles: false,
    });
    const sheets = tokenStylesheets(result.components.map(({ tag }) => tag)).map((specifier) =>
      specifier.split('/').at(-1),
    );
    if ('extraSheets' in fixture) {
      sheets.push(...fixture.extraSheets.filter((sheet) => !sheets.includes(sheet)));
    }
    const links = sheets.map(
      (sheet) => `<link rel="stylesheet" href="/__kimen_ssr__/tokens/${sheet}.css">`,
    );
    let html = result.html.replace(/<\/head>(?=\s*<body\b)/u, links.join('') + '</head>');
    if (name === 'linked') {
      const linked = linkShadowStyles(html);
      html = linked.html;
      Object.assign(shadowAssets, Object.fromEntries(linked.sheets));
    }
    const { outputFiles } = await esbuild.build({
      absWorkingDir: packageRoot,
      bundle: true,
      format: 'esm',
      minify: true,
      platform: 'browser',
      stdin: { contents: fixture.registration, resolveDir: packageRoot },
      target: 'es2022',
      write: false,
    });
    fixtures[name] = { html, script: outputFiles[0].text, sheets };
  }
  if (badgeInputHash(workspaceRoot) !== inputHash) {
    throw new Error('SSR fixture inputs changed during preparation. Run the command again.');
  }
  const output = join(workspaceRoot, SSR_ARTIFACT);
  await mkdir(dirname(output), { recursive: true });
  const staged = `${output}.${process.pid}.tmp`;
  try {
    await writeFile(
      staged,
      JSON.stringify({ ...fixtures.badge, fixtures, shadowAssets, inputHash }),
    );
    await rename(staged, output);
  } finally {
    await rm(staged, { force: true });
  }
  return { fixture: SSR_ARTIFACT };
}

async function buildProbeVariants(scratch) {
  return {
    clientOnly: await buildSandbox(join(scratch, 'client'), false),
    hydrateReady: await buildSandbox(join(scratch, 'server'), true),
  };
}

async function measureBuiltRelease(directory) {
  const serverDirectory = pathToFileURL(join(directory, 'dist/hydrate', '/'));
  const hydrate = await import(new URL('index.mjs', serverDirectory).href);
  return {
    hydrate,
    report: {
      server: await measureServerModules(serverDirectory),
      html: await measureHtml(hydrate, true),
    },
  };
}

async function runProbe({ prepareBrowser, releaseBuild, existingBuild }) {
  if (prepareBrowser) return prepareBrowserFixtures();
  if (existingBuild) return (await measureBuiltRelease(packageRoot)).report;
  const scratch = await realpath(await mkdtemp(join(tmpdir(), 'kimen-ssr-probe-')));
  try {
    const builds = releaseBuild
      ? await buildReleaseVariants(workspaceRoot, scratch)
      : await buildProbeVariants(scratch);
    const { clientOnly, hydrateReady } = builds;
    const serverDirectory = pathToFileURL(join(hydrateReady, 'dist/hydrate', '/'));
    const serverEntry = new URL('index.mjs', serverDirectory);
    const release = releaseBuild ? await measureBuiltRelease(hydrateReady) : undefined;
    const hydrate = release?.hydrate ?? (await import(serverEntry.href));
    const diagnostics = await probeDiagnostics(hydrate.renderToString);
    const server = release?.report.server ?? { esm: compressedSizes(await readFile(serverEntry)) };
    const measureRuntime = async (directory) =>
      compressedSizes(await readFile(join(directory, 'dist/components', RUNTIME_CHUNK), 'utf8'));
    const esbuild = sizeGateEsbuild(packageRoot);
    const measureReference = (directory) =>
      measureScript(PAGES.tenComponents.tags, { esbuild, packageRoot: directory });

    const client = {
      standaloneRuntime: comparison(
        await measureRuntime(clientOnly),
        await measureRuntime(hydrateReady),
      ),
      referenceRoute: comparison(
        await measureReference(clientOnly),
        await measureReference(hydrateReady),
      ),
    };
    if (releaseBuild) enforcePairedClientBudget(client);
    return {
      schemaVersion: 1,
      ...(releaseBuild
        ? { sourceCommit: builds.sourceCommit, buildMilliseconds: builds.buildMilliseconds }
        : {}),
      environment: {
        node: process.version,
        stencil: require(join(stencilRoot, 'package.json')).version,
        zlib: process.versions.zlib,
        brotli: process.versions.brotli,
      },
      server,
      client,
      html: release?.report.html ?? (await measureHtml(hydrate, false)),
      diagnostics,
    };
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (
    args.length > 1 ||
    args.some((arg) => !['--prepare-browser', '--release', '--release-built'].includes(arg))
  ) {
    throw new Error('Usage: node ssr-probe.mjs [--prepare-browser | --release | --release-built]');
  }
  const report = await runProbe({
    prepareBrowser: args[0] === '--prepare-browser',
    releaseBuild: args[0] === '--release',
    existingBuild: args[0] === '--release-built',
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}
