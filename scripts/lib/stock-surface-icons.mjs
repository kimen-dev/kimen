import { fileURLToPath } from 'node:url';

const { listBlocks } = await import(
  new URL('../../packages/catalog/dist/index.js', import.meta.url)
);

// The stock MCP Apps document and its server-side preflight use the same
// deliberately small icon inventory. Hosts building their own bundles select
// the modules their surfaces need.
export function stockSurfaceIcons(components) {
  const blockIcons = listBlocks()
    .filter(
      (block) => components === undefined || block.components.every((tag) => components.has(tag)),
    )
    .flatMap((block) => block.icons);
  return [...new Set(['circle-check', ...blockIcons])].sort();
}

export const stockSurfaceIconNames = Object.freeze(stockSurfaceIcons());

export function stockSurfaceModules(names) {
  return names.map((name) =>
    fileURLToPath(new URL(`../../packages/elements/icons/${name}.js`, import.meta.url)),
  );
}

export const stockSurfaceIconModules = Object.freeze(stockSurfaceModules(stockSurfaceIconNames));

// Spec 069 S14: the stock document and the bundled server also declare the
// selection as the only names a spec may use, so a glyph a component imports
// to draw itself is never offered to specs. Both builds evaluate this module
// right after the glyph imports, before anything can render or validate.
export const STOCK_SURFACE_ICON_SELECTION = 'kimen-stock:spec-icons';

export function stockSurfaceIconSelectionSource(names = stockSurfaceIconNames) {
  return `import { selectSpecIcons } from '@kimen/catalog';\nselectSpecIcons(${JSON.stringify(names)});\n`;
}

/** The esbuild plugin that serves the selection module, resolving the catalog from `resolveDir`. */
export function stockSurfaceIconSelectionPlugin(resolveDir, names = stockSurfaceIconNames) {
  return {
    name: 'stock-spec-icons',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^kimen-stock:spec-icons$/ }, (args) => ({
        namespace: 'kimen-stock',
        path: args.path,
      }));
      pluginBuild.onLoad({ filter: /.*/, namespace: 'kimen-stock' }, () => ({
        contents: stockSurfaceIconSelectionSource(names),
        loader: 'js',
        resolveDir,
      }));
    },
  };
}
