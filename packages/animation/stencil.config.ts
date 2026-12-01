import type { Config } from '@stencil/core';

// Stencil gives each tag its own CSS module ID. The native shadow style
// is identical across scene tags and requires no tag scoping.
export function sharedSceneStyle(source: string): string {
  return source.replace(
    /^\.\.\/\.\.\/player\/scene\.css\?tag=ki-scene-[a-z0-9-]+&encapsulation=shadow$/u,
    '../../player/scene.css?tag=ki-scene-process&encapsulation=shadow',
  );
}

export const config: Config = {
  namespace: 'kimenAnimation',
  tsconfig: 'tsconfig.stencil.json',
  rollupPlugins: {
    before: [
      {
        name: 'animation-delivery-chunks',
        resolveId: {
          order: 'pre',
          handler(
            this: {
              resolve(
                id: string,
                importer: string | undefined,
                options: { skipSelf: boolean },
              ): Promise<unknown>;
            },
            source: string,
            importer: string | undefined,
          ): Promise<unknown> | null {
            const shared = sharedSceneStyle(source);
            return shared === source ? null : this.resolve(shared, importer, { skipSelf: true });
          },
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
