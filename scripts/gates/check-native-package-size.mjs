import { execFileSync } from 'node:child_process';

// Spec 302 with the Calendar opacity fallback measures 698,567 B packed with bundled zlib
// and 3,261,050 B unpacked.
const limits = { size: 698_631, unpackedSize: 3_261_114 };
const [pack] = JSON.parse(
  execFileSync(
    'npm',
    ['pack', '--ignore-scripts', '--dry-run', '--json', './packages/react-native'],
    { encoding: 'utf8' },
  ),
);
for (const [metric, limit] of Object.entries(limits)) {
  const size = pack[metric];
  if (!Number.isSafeInteger(size) || size > limit) {
    throw new Error(
      `@kimen/react-native ${metric}: ${String(size)} B exceeds the ${limit} B budget`,
    );
  }
  console.log(`@kimen/react-native ${metric}: ${size} / ${limit} B`);
}
