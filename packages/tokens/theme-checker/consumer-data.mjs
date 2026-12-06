import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

export const SCHEMES = Object.freeze(['light', 'dark']);

let data;

export function consumerThemeData() {
  if (data !== undefined) return data;
  const {
    defaults: packed,
    types,
    ...variants
  } = JSON.parse(
    brotliDecompressSync(
      readFileSync(new URL('../dist/consumer-theme-data.br', import.meta.url)),
    ).toString(),
  );
  const publicPaths = [];
  let previousPath = [];
  const defaults = packed.map(([shared, suffix, value, flags]) => {
    previousPath = [...previousPath.slice(0, shared), ...suffix.split('.')];
    const path = previousPath.join('.');
    if (flags & 1) publicPaths.push(path);
    return [path, value, types[flags >> 1]];
  });
  data = { ...variants, defaults, publicPaths };
  return data;
}
