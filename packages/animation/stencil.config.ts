import { dirname, resolve } from 'node:path';

import type { Config } from '@stencil/core';

export const config: Config = {
  namespace: 'kimenAnimation',
  tsconfig: 'tsconfig.stencil.json',
  rollupPlugins: {
    before: [
      {
        name: 'animation-delivery-chunks',
        resolveId(source: string, importer?: string) {
          const [path, query] = source.split('?');
          if (path !== '../../player/scene.css' || !query || !importer) return null;
          const style = new URLSearchParams(query);
          if (
            style.get('encapsulation') !== 'shadow' ||
            !style.get('tag')?.startsWith('ki-scene-') ||
            style.has('mode')
          )
            return null;
          // Native shadow styles need no tag-specific scoping. Resolve their one shared module.
          return resolve(dirname(importer), path);
        },
        outputOptions(options: { hoistTransitiveImports?: boolean; entryFileNames?: string }) {
          if (options.hoistTransitiveImports !== false || options.entryFileNames !== '[name].js')
            return null;
          return {
            ...options,
            chunkFileNames: '[name].js',
            manualChunks(id: string) {
              if (id.includes('/@stencil/core/internal/client/')) return 'stencil-client';
              if (id.includes('/animation/src/player/')) return 'scene-player';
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
