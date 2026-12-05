import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { packedTarballSize } from '../../../scripts/lib/packed-tarball-size.mjs';
import { bundleNativeEntry } from './size.mjs';

it('measures the production native bundle with the same pinned gzip as packed sizes', () => {
  const tool = fileURLToPath(new URL('./size.mjs', import.meta.url));
  const stdout = execFileSync(process.execPath, [tool, '--measure'], { encoding: 'utf8' });
  const measured = JSON.parse(stdout.split('\nLargest of ', 1)[0]);
  const entry = './ki-textarea';
  const { contents } = bundleNativeEntry(entry).outputFiles[0];
  expect(measured[entry]).toBe(packedTarballSize(contents));
}, 30_000);
