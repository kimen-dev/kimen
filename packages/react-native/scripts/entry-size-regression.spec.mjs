import { expect, it } from 'vitest';
import { measureNativeInitialSize } from './size.mjs';

it.each([
  'ki-toolbar',
  'ki-user-menu',
  'ki-wizard',
  'ki-wizard-step',
  'ki-markdown',
  'ki-prompt-input',
  'ki-conversation-list',
])('keeps the initial production %s entry below 10,000 B gzip', (tag) => {
  expect(measureNativeInitialSize(`./${tag}`)).toBeLessThan(10_000);
});
