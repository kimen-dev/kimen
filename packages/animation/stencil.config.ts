import type { Config } from '@stencil/core';

export const config: Config = {
  namespace: 'kimenAnimation',
  tsconfig: 'tsconfig.stencil.json',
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
