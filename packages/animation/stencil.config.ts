import type { Config } from '@stencil/core';

/** Native shadow CSS is identical regardless of which scene registers it. */
export function sharedSceneStylesheet(source: string): string | undefined {
  const [file, query] = source.split('?');
  if (!file?.endsWith('/player/scene.css') || !query) return undefined;
  const options = new URLSearchParams(query);
  const tag = options.get('tag');
  if (
    !(tag === 'ki-explainer' || tag?.startsWith('ki-scene-')) ||
    tag === 'ki-scene-process' ||
    options.get('encapsulation') !== 'shadow'
  )
    return undefined;
  options.set('tag', 'ki-scene-process');
  return `${file}?${options.toString()}`;
}

export const config: Config = {
  namespace: 'kimenAnimation',
  tsconfig: 'tsconfig.stencil.json',
  rollupPlugins: {
    before: [
      {
        name: 'animation-delivery-chunks',
        resolveId(
          this: {
            resolve(
              id: string,
              importer: string | undefined,
              options: { skipSelf: true },
            ): Promise<{ id: string } | null>;
          },
          source: string,
          importer?: string,
        ) {
          const shared = sharedSceneStylesheet(source);
          return shared ? this.resolve(shared, importer, { skipSelf: true }) : null;
        },
        outputOptions(options: { hoistTransitiveImports?: boolean; entryFileNames?: string }) {
          if (options.hoistTransitiveImports !== false || options.entryFileNames !== '[name].js')
            return null;
          return {
            ...options,
            chunkFileNames: '[name].js',
            manualChunks(id: string) {
              if (id.includes('/@stencil/core/internal/client/')) return 'stencil-client';
              if (id.includes('/animation/src/player/') && !id.endsWith('/explainer-source.ts'))
                return 'scene-player';
              if (id.includes('/animation/src/engine/') || id.includes('/animation/src/contracts/'))
                return 'scene-engine';
              return undefined;
            },
          };
        },
      },
    ],
  },
  outputTargets: [
    { type: 'dist', esmLoaderPath: '../loader', collectionDir: null },
    {
      type: 'dist-custom-elements',
      customElementsExportBehavior: 'single-export-module',
      externalRuntime: false,
    },
    { type: 'docs-json', file: 'generated/docs.json' },
  ],
  sourceMap: true,
};
