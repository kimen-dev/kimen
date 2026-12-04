import { renderToString as stencilRender } from './renderer.mjs';
import { lightTableCss, tagSheets } from './token-sheets.mjs';

export { serializeProperty } from './renderer.mjs';

export async function renderToString(html, options) {
  const result = await stencilRender(html, options);
  if (result.diagnostics.length > 0) {
    throw new AggregateError(
      result.diagnostics,
      result.diagnostics.map(({ messageText }) => messageText).join('\n'),
    );
  }
  if (!result.html) throw new Error('SSR render returned no HTML');
  if (options?.fullDocument !== false && result.components.some(({ tag }) => tag === 'ki-table')) {
    result.html = result.html.replace(
      '</head>',
      `<style data-ki-ssr-table>${lightTableCss}</style></head>`,
    );
  }
  return result;
}

export function tokenStylesheets(tags) {
  const sheets = new Set();
  const visited = new Set();
  function visit(tag) {
    if (visited.has(tag) || !Object.hasOwn(tagSheets, tag)) return;
    visited.add(tag);
    const { sheet, children } = tagSheets[tag];
    if (sheet) sheets.add(tag);
    for (const child of children) visit(child);
  }
  for (const tag of tags) visit(tag);
  return ['core', ...[...sheets].sort()].map((sheet) => `@kimen/tokens/css/${sheet}`);
}
