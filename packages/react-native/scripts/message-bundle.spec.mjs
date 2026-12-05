import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { bundleNativeConsumer, bundleNativeEntry } from './size.mjs';

function measure(bundle) {
  return gzipSync(bundle.outputFiles[0].contents, { level: 9 }).length;
}

it('keeps literal Conversation within the main-branch cap and excludes the Markdown parser', () => {
  const conversation = bundleNativeEntry('./ki-conversation', { metafile: true });
  const markdown = bundleNativeEntry('./ki-markdown', { metafile: true });
  const includesParser = ({ metafile }) =>
    Object.keys(metafile.inputs)
      .filter((file) => file.startsWith('dist/'))
      .some((file) =>
        readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').includes(
          'function parseMarkdown(',
        ),
      );
  expect(includesParser(markdown)).toBe(true);
  expect(includesParser(conversation)).toBe(false);
  expect(measure(conversation)).toBeLessThanOrEqual(3934);
});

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
