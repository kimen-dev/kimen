import { execFileSync } from 'node:child_process';

// Spec 302 measures 697,593 B packed with bundled zlib and 3,258,954 B unpacked.
const limits = { size: 697_657, unpackedSize: 3_259_018 };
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
