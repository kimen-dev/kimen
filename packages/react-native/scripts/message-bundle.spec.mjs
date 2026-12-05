import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { bundleNativeConsumer, bundleNativeEntry } from './size.mjs';

function measure(bundle) {
  return gzipSync(bundle.outputFiles[0].contents, { level: 9 }).length;
}

it('keeps literal Message below 10 KB and leaves Markdown to the composed consumer', () => {
  const message = measure(bundleNativeEntry('./ki-message'));
  const markdown = measure(bundleNativeEntry('./ki-markdown'));
  const composed = measure(
    bundleNativeConsumer(`
    export { KiMessage } from "@kimen/react-native/ki-message";
    export { KiMarkdown } from "@kimen/react-native/ki-markdown";
  `),
  );

  expect(message).toBeLessThan(10_000);
  expect(composed).toBeGreaterThan(message);
  expect(composed).toBeLessThanOrEqual(message + markdown);
});
