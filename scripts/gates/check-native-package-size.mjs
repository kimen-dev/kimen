import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import { nativeThemeExports } from '../../packages/react-native/scripts/tokens/theme-entries.mjs';

// The conversation, navigation and AI composites with all registered themes
// measure 779,712 B packed with bundled zlib and 3,605,356 B unpacked.
const limits = { size: 779_776, unpackedSize: 3_605_420 };
const [pack] = JSON.parse(
  execFileSync(
    'npm',
    ['pack', '--ignore-scripts', '--dry-run', '--json', './packages/react-native'],
    { encoding: 'utf8' },
  ),
);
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
for (const [metric, limit] of Object.entries(limits)) {
  const size = pack[metric];
  if (!Number.isSafeInteger(size) || size > limit) {
    throw new Error(
      `@kimen/react-native ${metric}: ${String(size)} B exceeds the ${limit} B budget`,
    );
  }
  console.log(`@kimen/react-native ${metric}: ${size} / ${limit} B`);
}
