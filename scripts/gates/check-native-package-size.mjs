import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { gunzipSync } from 'node:zlib';

import { nativeThemeExports } from '../../packages/react-native/scripts/tokens/theme-entries.mjs';
import { packedTarballSize } from '../lib/packed-tarball-size.mjs';

// The integration train measures 933,946 B with pinned gzip and 4,162,986 B unpacked.
// The merged native overlays unpack to 4,164,477 B. Keep 64 B above that measurement.
const limits = { size: 934_406, unpackedSize: 4_164_541 };
const directory = mkdtempSync(join(tmpdir(), 'kimen-native-package-size-'));
let pack;
let size;
try {
  [pack] = JSON.parse(
    execFileSync(
      'npm',
      [
        'pack',
        '--ignore-scripts',
        '--json',
        '--pack-destination',
        directory,
        './packages/react-native',
      ],
      { encoding: 'utf8' },
    ),
  );
  const archive = readFileSync(join(directory, basename(pack.filename)));
  size = packedTarballSize(gunzipSync(archive));
} finally {
  rmSync(directory, { recursive: true, force: true });
}
const components = JSON.parse(readFileSync('packages/react-native/native-components.json', 'utf8'));
const expected = new Set(
  Object.values(nativeThemeExports(Object.keys(components)))
    .flatMap(Object.values)
    .map((target) => target.slice('./'.length)),
);
const packed = new Set(pack.files.map(({ path }) => path));
const isThemeArtifact = (path) =>
  (path.startsWith('dist/theme/') && path.endsWith('.js')) ||
  (path.startsWith('dist/types/react-native/src/generated/tokens/') && path.endsWith('.d.ts'));
const missing = [...expected].filter((path) => !packed.has(path)).sort();
const orphan = [...packed].filter((path) => isThemeArtifact(path) && !expected.has(path)).sort();
if (missing.length || orphan.length) {
  const issues = [];
  if (missing.length) issues.push(`missing native theme artifacts: ${missing.join(', ')}`);
  if (orphan.length) issues.push(`orphan native theme artifacts: ${orphan.join(', ')}`);
  throw new Error(issues.join('\n'));
}
for (const [metric, bytes] of Object.entries({ size, unpackedSize: pack.unpackedSize })) {
  const limit = limits[metric];
  if (!Number.isSafeInteger(bytes) || bytes > limit) {
    throw new Error(
      `@kimen/react-native ${metric}: ${String(bytes)} B exceeds the ${limit} B budget`,
    );
  }
  console.log(`@kimen/react-native ${metric}: ${bytes} / ${limit} B`);
}
