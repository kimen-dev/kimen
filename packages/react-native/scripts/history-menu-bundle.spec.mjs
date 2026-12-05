import { expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

it('keeps the production history consumer with its native menu within its gzip budget', () => {
  const entry = './ki-conversation-list';
  const { outputFiles } = bundleNativeEntry(entry);
  expect(measureGzipSize(outputFiles[0].contents)).toBeLessThanOrEqual(budgets[entry]);
});
