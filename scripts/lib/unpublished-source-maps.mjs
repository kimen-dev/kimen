#!/usr/bin/env node
// No published package ships a source map (#827, founder decision of
// 2026-12-09). The packages compiled only with `tsc -b` emit none. Elements
// and Animation still write a map beside each module, which this repository's
// tools read; those packages leave the maps out through package.json
// `files`, and their prune pass drops each module's link
// (packages/elements/scripts/prune-package-outputs.mjs). ng-packagr always
// writes the Angular bundle's map, and nothing in this repository reads it:
// after that build, this pass removes every map under the directory it is
// given, with the link of the module beside it. It is idempotent.
//
// Usage, from a package directory: node ../../scripts/lib/unpublished-source-maps.mjs dist
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * `source` without the lines that link the map `mapName`, or null when it
 * has none. A bundled module can carry the same link twice (Stencil's ESM
 * index does), and a link left behind sends a consumer tool after a map the
 * package no longer ships.
 */
export function withoutSourceMapLink(source, mapName) {
  const link = `//# sourceMappingURL=${mapName}`;
  const lines = source.split('\n');
  const kept = lines.filter((line) => line.trim() !== link);
  return kept.length === lines.length ? null : `${kept.join('\n').trimEnd()}\n`;
}

/**
 * Removes every source map under `directory`, and the link to it from the
 * module it is named after. Returns the removed maps, relative to `directory`.
 */
export async function removeSourceMaps(directory) {
  // A missing directory means the build did not run: fail rather than pass silently.
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  const maps = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.map'))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
  for (const map of maps) {
    const module = map.slice(0, -'.map'.length);
    let source;
    try {
      source = await readFile(module, 'utf8');
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
    const unlinked = source === undefined ? null : withoutSourceMapLink(source, basename(map));
    if (unlinked !== null) await writeFile(module, unlinked);
    await rm(map);
  }
  return maps.map((map) => relative(directory, map).split(sep).join('/'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const directory = resolve(process.argv[2] ?? 'dist');
  removeSourceMaps(directory).then(
    (maps) => {
      process.stdout.write(
        `REMOVE source maps: PASS (${maps.length === 0 ? 'none' : `${String(maps.length)} under ${basename(directory)}`})\n`,
      );
    },
    (error) => {
      process.stderr.write(`REMOVE source maps: FAIL — ${error.message}\n`);
      process.exitCode = 1;
    },
  );
}
