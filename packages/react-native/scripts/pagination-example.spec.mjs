import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('uses the native button touch target in the Pagination example', () => {
  const guide = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const example = guide
    .split('```')
    .find((section) => section.startsWith('tsx\n') && section.includes('function NextResults'));
  expect(example).toContain("import { KiButton } from '@kimen/react-native/ki-button'");
  expect(example).toMatch(/<KiButton\b[^>]*onClick=\{[\s\S]*?>\s*Next results\s*<\/KiButton>/u);
});
