import { copyFile, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { patchHydrateDom } from './patch-hydrate-dom.mjs';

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
  // The mock serializer skips sole blank text children before emitting RCDATA.
  // A textarea's blank text is itself its native default form value.
  const blankTextChild =
    /(const [\w$]+=([\w$]+)==="template"\?[\w$]+\.content\.childNodes:[\w$]+\([\w$]+\);const [\w$]+=[\w$]+\.length;if\([\w$]+>0\)\{if\([\w$]+===1&&[\w$]+\[0\]\.nodeType===3&&\(typeof [\w$]+\[0\]\.nodeValue!=="string"\|\|)([\w$]+\[0\]\.nodeValue\.trim\(\)==="")/gu;
  if (renderer.match(blankTextChild)?.length !== 1) {
    throw new Error('Review Stencil textarea serialization before publishing');
  }
  // Stencil's serializer treats every template child of a hydrated host
  // as a declarative shadow root, including authored inert templates.
  const shadowTemplate =
    /([\w$]+\[[\w$]+\])\.nodeName\.toLowerCase\(\)==="template"&&([\w$]+)(?=;if\()/gu;
  if (renderer.match(shadowTemplate)?.length !== 1) {
    throw new Error('Review Stencil template serialization before publishing');
  }
  const patchedRenderer = renderer
    .replaceAll(globalRejectionHandler, '')
    .replaceAll(
      shadowTemplate,
      '$1.nodeName.toLowerCase()==="template"&&$1.hasAttribute("shadowrootmode")&&$2',
    )
    .replaceAll(
      blankTextChild,
      (_match, prefix, tag, blank) => `${prefix}${tag}!=="textarea"&&${blank}`,
    );
  await Promise.all([
    writeFile(new URL('renderer.mjs', dist), patchHydrateDom(patchedRenderer)),
    rename(new URL('index.d.ts', dist), new URL('renderer.d.mts', dist)),
    rm(new URL('index.js', dist), { force: true }),
    writeFile(
      new URL('token-sheets.mjs', dist),
      `export const tagSheets = ${JSON.stringify(tagSheets)};\nexport const lightTableCss = ${JSON.stringify(lightTableCss)};\n`,
    ),
  ]);
  await Promise.all([
    copyFile(new URL('hydrate-entry.mjs.txt', import.meta.url), new URL('index.mjs', dist)),
    copyFile(new URL('ssr-dom.mjs', import.meta.url), new URL('dom.mjs', dist)),
    copyFile(
      new URL('ssr-native-actions.mjs', import.meta.url),
      new URL('ssr-native-actions.mjs', dist),
    ),
    copyFile(
      new URL('ssr-id-references.mjs', import.meta.url),
      new URL('ssr-id-references.mjs', dist),
    ),
    copyFile(new URL('hydrate-entry.d.mts.txt', import.meta.url), new URL('index.d.mts', dist)),
  ]);
}
