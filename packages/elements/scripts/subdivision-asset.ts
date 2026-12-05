import { resolve } from 'node:path';
import type { Config } from '@stencil/core';
import {
  subdivisionCodes,
  subdivisionRegions,
} from '../src/components/ki-date-picker/ki-date-picker.subdivision-data';

type BuildOutput = Extract<NonNullable<Config['outputTargets']>[number], { type: 'custom' }>;

/** Ship CLDR data next to the browser chunks that resolve its relative URL. */
export const subdivisionAsset: BuildOutput = {
  type: 'custom',
  name: 'kimen-subdivision-asset',
  async generator(config, compiler) {
    const data = JSON.stringify({ subdivisionCodes, subdivisionRegions });
    await Promise.all(
      ['components', 'esm', 'cjs', 'kimen'].map((directory) =>
        compiler.fs.writeFile(
          resolve(config.rootDir ?? '.', 'dist', directory, 'ki-date-picker.subdivisions.json'),
          data,
        ),
      ),
    );
  },
};
