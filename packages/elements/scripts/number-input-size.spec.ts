import { fileURLToPath } from 'node:url';
import smallLib from '@size-limit/preset-small-lib';
import sizeLimit from 'size-limit';
import type { PluginCheck } from 'size-limit';
import { expect, it } from 'vitest';
import { RUNTIME_CHUNK } from './component-chunk-names.mjs';

it('keeps the web number-input bundle within its shared-code size targets', async () => {
  const entry = fileURLToPath(new URL('../dist/components/ki-number-input.js', import.meta.url));
  const marginal: PluginCheck = { files: [entry], ignore: [`./${RUNTIME_CHUNK}`] };
  const worstCase: PluginCheck = { files: [entry] };
  await sizeLimit([smallLib], { checks: [marginal, worstCase] });
  expect.soft(marginal.size).toBeLessThanOrEqual(5_840);
  // The shared Stencil client brings this case to 12,247 B Brotli. Allow 64 B.
  expect(worstCase.size).toBeLessThanOrEqual(12_311);
});
