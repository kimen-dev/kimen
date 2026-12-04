import { readFile, readdir } from 'node:fs/promises';
import { compressedSizes } from './page-weight.mjs';

export const ssrDocument = (markup) =>
  `<!doctype html><html lang="en" data-ki-theme="onmars" data-ki-color-scheme="light"><head><meta charset="utf-8"><title>SSR fixture</title></head><body>${markup}</body></html>`;

export async function renderDeliveredDocument(hydrate, markup, options) {
  const result = await hydrate.renderToString(ssrDocument(markup), options);
  const stylesheets = hydrate.tokenStylesheets(result.components.map(({ tag }) => tag));
  const links = stylesheets.map(
    (sheet) => `<link rel="stylesheet" href="/tokens/${sheet.split('/').at(-1)}.css">`,
  );
  return {
    ...result,
    html: result.html.replace(/<\/head>(?=\s*<body\b)/u, links.join('') + '</head>'),
    stylesheets,
  };
}

export async function measureServerModules(directory) {
  const esm = { raw: 0, gzip: 0, brotli: 0 };
  const modules = {};
  for (const file of (await readdir(directory)).filter((name) => name.endsWith('.mjs')).sort()) {
    const bytes = compressedSizes(await readFile(new URL(file, directory)));
    modules[file] = bytes;
    for (const encoding of Object.keys(esm)) esm[encoding] += bytes[encoding];
  }
  return { esm, modules };
}
