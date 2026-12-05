import { fileURLToPath } from 'node:url';
import smallLib from '@size-limit/preset-small-lib';
import sizeLimit from 'size-limit';
import type { PluginCheck } from 'size-limit';
import { expect, it } from 'vitest';

import { SSR_CLIENT_BROTLI_ALLOWANCE } from './ssr-policy.mjs';
import { RUNTIME_CHUNK } from './component-chunk-names.mjs';
import { NUMBER_INPUT_ENTRY_CEILINGS } from './run-size-limit.mjs';

it('keeps the web number-input bundle within its shared-code size targets', async () => {
  const entry = fileURLToPath(new URL('../dist/components/ki-number-input.js', import.meta.url));
  const marginal: PluginCheck = { files: [entry], ignore: [`./${RUNTIME_CHUNK}`] };
  const worstCase: PluginCheck = { files: [entry] };
  expect(NUMBER_INPUT_ENTRY_CEILINGS.marginal).toBeLessThan(5_835);
  expect(NUMBER_INPUT_ENTRY_CEILINGS.worstCase).toBeLessThan(12_192);
  await sizeLimit([smallLib], { checks: [marginal, worstCase] });
  expect.soft(marginal.size).toBeLessThanOrEqual(NUMBER_INPUT_ENTRY_CEILINGS.marginal);
  expect(worstCase.size).toBeLessThanOrEqual(
    NUMBER_INPUT_ENTRY_CEILINGS.worstCase + SSR_CLIENT_BROTLI_ALLOWANCE,
  );
});
