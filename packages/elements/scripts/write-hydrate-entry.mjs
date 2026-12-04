import { copyFile, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';

const dist = new URL('../dist/hydrate/', import.meta.url);
if (process.env.KIMEN_SSR_CLIENT_ONLY !== '1') {
  const { components } = JSON.parse(
    await readFile(new URL('../generated/docs.json', import.meta.url), 'utf8'),
  );
  const css = new Set(await readdir(new URL('../../tokens/dist/css/', import.meta.url)));
  const lightTableCss = await readFile(
    new URL('../src/components/ki-table/ki-table.css', import.meta.url),
    'utf8',
  );
  const tagSheets = Object.fromEntries(
    components.map(({ tag, dependencies }) => [
      tag,
      { sheet: css.has(`${tag}.css`), children: [...dependencies].sort() },
    ]),
  );
  const renderer = await readFile(new URL('index.mjs', dist), 'utf8');
  // Stencil's runner catches render failures per request. Its process listener
  // would also change rejection handling for promises the renderer does not own.
  const globalRejectionHandler =
    /if\("process"in globalThis&&typeof process\.on==="function"&&!process\.__stencilErrors\)\{process\.__stencilErrors=true;process\.on\("unhandledRejection",\(([\w$]+)=>\{console\.log\("unhandledRejection",\1\)\}\)\)\}/gu;
  if (renderer.match(globalRejectionHandler)?.length !== 1) {
    throw new Error('Review Stencil hydrate runner rejection handling before publishing');
  }
  await Promise.all([
    writeFile(new URL('renderer.mjs', dist), renderer.replaceAll(globalRejectionHandler, '')),
    rename(new URL('index.d.ts', dist), new URL('renderer.d.mts', dist)),
    rm(new URL('index.js', dist), { force: true }),
    writeFile(
      new URL('token-sheets.mjs', dist),
      `export const tagSheets = ${JSON.stringify(tagSheets)};\nexport const lightTableCss = ${JSON.stringify(lightTableCss)};\n`,
    ),
  ]);
  await Promise.all([
    copyFile(new URL('hydrate-entry.mjs.txt', import.meta.url), new URL('index.mjs', dist)),
    copyFile(new URL('hydrate-entry.d.mts.txt', import.meta.url), new URL('index.d.mts', dist)),
  ]);
}
