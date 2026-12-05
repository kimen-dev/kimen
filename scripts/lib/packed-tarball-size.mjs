import { gzipSync } from './vendor/generated/fflate-gzip.mjs';

// Independent release verification runs directly from a clean checkout.
/** Measure the npm tar stream with the same compressor in every gate. */
export function packedTarballSize(tar) {
  return gzipSync(tar, { level: 9, mtime: 0 }).length;
}
