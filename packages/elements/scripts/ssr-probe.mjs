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

import { RUNTIME_CHUNK } from './component-chunk-names.mjs';
import { generateIconModules } from './generate-icons.mjs';
import { PAGES, compressedSizes, measureScript, sizeGateEsbuild } from './page-weight.mjs';
import { SSR_WORKSPACE_ROOT as workspaceRoot, badgeInputHash } from './ssr-fixture-inputs.ts';
import { BADGE_HTML, SSR_ARTIFACT, badgeDocument, badgeRegistration } from './ssr-fixtures.ts';
import { buildReleaseVariants } from './ssr-release-build.mjs';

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
const input = '<ki-input label="Topic" value="Kimen"></ki-input>';
const inputFalse = '<ki-input label="Topic" value="Kimen" disabled="false"></ki-input>';
const alert = '<ki-alert tone="danger" heading="Notice">Check the settings.</ki-alert>';
const card = '<ki-card heading="Settings">Account preferences</ki-card>';
const button = '<ki-button>Save</ki-button>';
// The registrations and initial markup follow the same settings route as size.
const referenceRoute = [
  button,
  input,
  '<ki-select label="Region"><ki-option value="eu">Europe</ki-option></ki-select>',
  '<ki-checkbox>Notifications</ki-checkbox>',
  '<ki-dialog heading="Confirm">Confirm settings</ki-dialog>',
  card,
  '<ki-tabs><ki-tab value="general">General</ki-tab><ki-tab-panel value="general">Account</ki-tab-panel></ki-tabs>',
  alert,
  '<ki-toast>Settings saved</ki-toast>',
  '<ki-table><table><thead><tr><th>Setting</th></tr></thead><tbody><tr><td>Language</td></tr></tbody></table></ki-table>',
].join('');
const fixtures = {
  button,
  mixed: `<section>${BADGE_HTML}${card}${input}${alert}${button}</section>`,
  dialog: `<ki-dialog heading="Preferences">${input}${alert}${button}</ki-dialog>`,
};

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

async function measureHtml(renderToString) {
  const measurements = {};
  for (const [name, markup] of Object.entries({ ...fixtures, referenceRoute })) {
    measurements[name] = {};
    for (const count of name === 'referenceRoute' ? [1] : [1, 20]) {
      const plain = document(markup.repeat(count));
      const plainBytes = compressedSizes(plain);
      const instance = { plain: plainBytes };
      for (const mode of Object.keys(modes)) {
        const { html, diagnostics } = await render(renderToString, plain, mode);
        const bytes = compressedSizes(html);
        const styleBytes = [...html.matchAll(stylePattern)].reduce(
          (sum, match) => sum + Buffer.byteLength(match[1]),
          0,
        );
        instance[mode] = { bytes, delta: delta(plainBytes, bytes), styleBytes, diagnostics };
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

async function prepareBadge(hydrateReady, renderToString, inputHash) {
  const html = requireCleanRender(await render(renderToString, badgeDocument, 'dsd'));
  const { outputFiles } = await sizeGateEsbuild(packageRoot).build({
    absWorkingDir: hydrateReady,
    bundle: true,
    format: 'esm',
    minify: true,
    platform: 'browser',
    stdin: { contents: badgeRegistration, resolveDir: hydrateReady },
    target: 'es2022',
    write: false,
  });
  const script = outputFiles[0].text;
  if (badgeInputHash(workspaceRoot) !== inputHash) {
    throw new Error('SSR badge inputs changed during preparation. Run the command again.');
  }
  const output = join(workspaceRoot, SSR_ARTIFACT);
  await mkdir(dirname(output), { recursive: true });
  const staged = `${output}.${process.pid}.tmp`;
  try {
    await writeFile(staged, JSON.stringify({ html, script, inputHash }));
    await rename(staged, output);
  } finally {
    await rm(staged, { force: true });
  }
  return { fixture: SSR_ARTIFACT };
}

async function buildProbeVariants(scratch, prepareBrowser) {
  return {
    clientOnly: prepareBrowser ? undefined : await buildSandbox(join(scratch, 'client'), false),
    hydrateReady: await buildSandbox(join(scratch, 'server'), true),
  };
}

async function runProbe({ prepareBrowser, releaseBuild }) {
  let inputHash;
  if (prepareBrowser) {
    await rm(join(workspaceRoot, SSR_ARTIFACT), { force: true });
    inputHash = badgeInputHash(workspaceRoot);
  }
  const scratch = await realpath(await mkdtemp(join(tmpdir(), 'kimen-ssr-probe-')));
  try {
    const builds = releaseBuild
      ? await buildReleaseVariants(workspaceRoot, scratch)
      : await buildProbeVariants(scratch, prepareBrowser);
    const { clientOnly, hydrateReady } = builds;
    const hydrateDirectory = releaseBuild ? 'hydrate-measurement' : 'dist/hydrate';
    const serverEntry = join(hydrateReady, hydrateDirectory, 'index.mjs');
    const { renderToString } = await import(pathToFileURL(serverEntry).href);
    if (clientOnly === undefined)
      return await prepareBadge(hydrateReady, renderToString, inputHash);
    const diagnostics = await probeDiagnostics(renderToString);
    const measureRuntime = async (directory) =>
      compressedSizes(await readFile(join(directory, 'dist/components', RUNTIME_CHUNK), 'utf8'));
    const esbuild = sizeGateEsbuild(packageRoot);
    const measureReference = (directory) =>
      measureScript(PAGES.tenComponents.tags, { esbuild, packageRoot: directory });

    return {
      schemaVersion: 1,
      ...(releaseBuild ? { sourceCommit: builds.sourceCommit } : {}),
      environment: {
        node: process.version,
        stencil: require(join(stencilRoot, 'package.json')).version,
        zlib: process.versions.zlib,
        brotli: process.versions.brotli,
      },
      server: { esm: compressedSizes(await readFile(serverEntry, 'utf8')) },
      client: {
        standaloneRuntime: comparison(
          await measureRuntime(clientOnly),
          await measureRuntime(hydrateReady),
        ),
        referenceRoute: comparison(
          await measureReference(clientOnly),
          await measureReference(hydrateReady),
        ),
      },
      html: await measureHtml(renderToString),
      diagnostics,
    };
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length > 1 || args.some((arg) => arg !== '--prepare-browser' && arg !== '--release')) {
    throw new Error('Usage: node ssr-probe.mjs [--prepare-browser | --release]');
  }
  const report = await runProbe({
    prepareBrowser: args[0] === '--prepare-browser',
    releaseBuild: args[0] === '--release',
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}
