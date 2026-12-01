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
          // Stencil includes the requesting tag in style imports. This
          // stylesheet is identical for every scene using native shadow DOM.
          const match =
            /^(.*\/player\/scene\.css)\?tag=ki-scene-[a-z0-9-]+&encapsulation=shadow$/u.exec(
              source,
            );
          if (!match?.[1] || !importer) return null;
          return `${resolve(dirname(importer), match[1])}?tag=ki-scene&encapsulation=shadow`;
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
