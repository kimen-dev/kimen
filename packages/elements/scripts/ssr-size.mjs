import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import {
  SSR_CLIENT_BROTLI_ALLOWANCE,
  htmlGrowthCeiling,
  referenceRouteHtmlBaseline,
} from './ssr-policy.mjs';
import * as hydrate from '../dist/hydrate/index.mjs';
import { PAGES, compressedSizes, measureScript, sizeGateEsbuild } from './page-weight.mjs';
import { BADGE_HTML } from './ssr-fixtures.ts';
import { fixtures, referenceRoute, routeComponents } from './ssr-markup.mjs';
import { linkShadowStyles } from './ssr-shadow-css.mjs';
import { measureServerModules, renderDeliveredDocument } from './ssr-measurement.mjs';

const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const baselinePath = new URL(
  '../../../specs/309-web-ssr-progressive-enhancement/release-baseline.json',
  import.meta.url,
);
const routeBaselinePath = new URL('./baselines.json', baselinePath);
const buildOptions = {
  buildId: 'kimen-ssr',
  removeUnusedStyles: false,
  serializeShadowRoot: 'declarative-shadow-dom',
};
async function renderFixture(markup, options = buildOptions) {
  const started = performance.now();
  const result = await renderDeliveredDocument(hydrate, markup, options);
  return {
    html: result.html,
    stylesheets: result.stylesheets,
    renderMs: performance.now() - started,
    components: result.components.map(({ tag }) => tag),
  };
}

function measureLinkedShadows(html) {
  const linked = linkShadowStyles(html);
  const htmlBytes = compressedSizes(linked.html);
  const files = [...linked.sheets.entries()].map(([href, css]) => ({
    href,
    bytes: compressedSizes(css),
  }));
  if (files.length === 0) throw new Error('The linked CSS experiment found no shadow stylesheet');
  return {
    html: htmlBytes,
    files,
    cold: Object.fromEntries(
      Object.entries(htmlBytes).map(([encoding, size]) => [
        encoding,
        size + files.reduce((total, file) => total + file.bytes[encoding], 0),
      ]),
    ),
  };
}

async function measure() {
  const coldRoute = await renderFixture(referenceRoute);
  const warmRoute = await renderFixture(referenceRoute);
  const html = {};
  for (const [index, markup] of routeComponents.entries()) {
    const { html: response } = await renderFixture(markup);
    html[PAGES.tenComponents.tags[index]] = compressedSizes(response);
  }
  html.badge = compressedSizes((await renderFixture(BADGE_HTML)).html);
  html.tenComponents = compressedSizes(warmRoute.html);
  html.dialog = compressedSizes((await renderFixture(fixtures.dialog)).html);
  const repeated = fixtures.button.repeat(20);
  const inline = (await renderFixture(repeated)).html;
  html.twentyButtons = compressedSizes(inline);
  const scoped = (await renderFixture(repeated, { ...buildOptions, serializeShadowRoot: 'scoped' }))
    .html;
  const { esm: server } = await measureServerModules(new URL('../dist/hydrate/', import.meta.url));
  const client = await measureScript(PAGES.tenComponents.tags, {
    esbuild: sizeGateEsbuild(packageRoot),
    packageRoot,
  });
  return {
    environment: {
      node: process.version,
      zlib: process.versions.zlib,
      brotli: process.versions.brotli,
      bundledZlib: !process.config.variables.node_shared_zlib,
    },
    server,
    client,
    html,
    twentyButtons: {
      inline: html.twentyButtons,
      scoped: compressedSizes(scoped),
      linked: measureLinkedShadows(inline),
    },
    route: {
      sheets: warmRoute.stylesheets,
      tags: warmRoute.components,
      coldRenderMs: coldRoute.renderMs,
      warmRenderMs: warmRoute.renderMs,
    },
  };
}

function enforce(measured, baseline) {
  const failures = [];
  const check = (label, actual, limit) => {
    if (!Number.isSafeInteger(limit) || limit <= 0 || actual > limit) {
      failures.push(`${label}: ${actual} B, ceiling ${limit} B`);
    }
  };
  for (const [encoding, actual] of Object.entries(measured.server)) {
    check(`server ${encoding}`, actual, baseline.serverCeilings[encoding]);
  }
  check(
    'ten-component client Brotli',
    measured.client.brotli,
    baseline.clientBrotliCeiling ??
      baseline.clientWithoutHydrateBrotli + SSR_CLIENT_BROTLI_ALLOWANCE,
  );
  for (const [fixture, value] of Object.entries(measured.html)) {
    for (const [encoding, actual] of Object.entries(value)) {
      check(
        `${fixture} HTML ${encoding}`,
        actual,
        baseline.htmlCeilings?.[fixture]?.[encoding] ??
          htmlGrowthCeiling(baseline.html[fixture]?.[encoding]),
      );
    }
  }
  if (failures.length) throw new Error(failures.join('\n'));
}

const measured = await measure();
process.stdout.write(JSON.stringify(measured, null, 2) + '\n');
if (process.argv[2] !== '--measure') {
  const [baseline, { releaseBuild }] = await Promise.all(
    [baselinePath, routeBaselinePath].map(async (path) => JSON.parse(await readFile(path, 'utf8'))),
  );
  baseline.html.tenComponents = referenceRouteHtmlBaseline(releaseBuild.html.referenceRoute['1']);
  enforce(measured, baseline);
}
