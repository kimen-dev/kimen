import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry } from './size.mjs';

it('keeps conversation history and its canonical URL policy within the measured gzip ceiling', () => {
  // The shared canonical policy measures 11,616 B with this entry. Reserve 64 B.
  const limit = 11_680;
  const { outputFiles } = bundleNativeEntry('./ki-conversation-list');
  expect(budgets['./ki-conversation-list']).toBe(limit);
  expect(gzipSync(outputFiles[0].contents, { level: 9 }).length).toBeLessThanOrEqual(limit);
});
