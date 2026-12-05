import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

const caps = JSON.parse(readFileSync(new URL('../size-budgets.json', import.meta.url), 'utf8'));

it.each(['./ki-popover', './ki-menu', './ki-notification-center'])(
  'keeps the deferred sheet and history code out of the eager %s consumer',
  (entry) => {
    const { outputFiles, metafile } = bundleNativeEntry(entry, { metafile: true });
    const [output] = outputFiles;
    const bundledModules = Object.keys(metafile.inputs)
      .filter((name) => name.startsWith('dist/'))
      .map((name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'));
    for (const module of bundledModules) {
      expect(module).not.toMatch(
        /\/\/ src\/(?:deferred-(?:composite-sheet|sheet-layout|menu-surface)|conversation-history-row)\.tsx/u,
      );
    }
    expect(caps[entry]).toBeLessThanOrEqual(measureGzipSize(output.contents) + 64);
  },
);
