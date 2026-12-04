import { join } from 'node:path';
import type { Config } from '@stencil/core';

import { config as clientConfig } from './stencil.config';

if (process.env['KIMEN_SSR_PROBE_ROOT'] !== __dirname) {
  throw new Error('Run scripts/ssr-probe.mjs to build in an isolated workspace');
}

const outputDir = join(__dirname, 'dist');
const standalone = clientConfig.outputTargets?.find(
  (target) => target.type === 'dist-custom-elements',
);
if (!standalone) throw new Error('SSR probe requires the Elements standalone output target');

export const config: Config = {
  ...clientConfig,
  sourceMap: false,
  validatePrimaryPackageOutputTarget: false,
  outputTargets: [
    { ...standalone, dir: join(outputDir, 'components') },
    ...(process.env['KIMEN_SSR_PROBE_HYDRATE'] === '1'
      ? [
          {
            type: 'dist-hydrate-script' as const,
            dir: join(outputDir, 'hydrate'),
            minify: true,
            generatePackageJson: false,
          },
        ]
      : []),
  ],
};
