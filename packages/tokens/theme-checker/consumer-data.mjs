import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

export const SCHEMES = Object.freeze(['light', 'dark']);

let data;

export function consumerThemeData() {
  data ??= JSON.parse(
    brotliDecompressSync(
      readFileSync(new URL('../dist/consumer-theme-data.br', import.meta.url)),
    ).toString(),
  );
  return data;
}
