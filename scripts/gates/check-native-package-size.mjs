import { execFileSync } from 'node:child_process';

// Spec 302 with the Calendar contrast fix measures 698,521 B packed with bundled zlib
// and 3,260,761 B unpacked.
const limits = { size: 698_585, unpackedSize: 3_260_825 };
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
