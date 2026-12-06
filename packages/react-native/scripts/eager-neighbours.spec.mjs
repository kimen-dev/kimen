import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { bundleNativeEntry, measureGzipSize, staticOutputs } from './size.mjs';

const caps = JSON.parse(readFileSync(new URL('../size-budgets.json', import.meta.url), 'utf8'));

it.each(['./ki-popover', './ki-menu', './ki-notification-center'])(
  'keeps the deferred sheet and history code out of the eager %s consumer',
  (entry) => {
    const {
      metafile: { outputs },
    } = bundleNativeEntry(entry, { splitting: true });
    const root = Object.keys(outputs).find((path) => outputs[path].entryPoint === '<stdin>');
    const initial = staticOutputs(outputs, root);
    for (const [file, { inputs }] of Object.entries(outputs)) {
      for (const [name, { bytesInOutput }] of Object.entries(inputs)) {
        if (!name.startsWith('dist/') || bytesInOutput === 0) continue;
        const module = readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
        expect(module).not.toMatch(
          /\/\/ src\/(?:deferred-(?:composite-sheet|menu-surface)|conversation-history-(?:body|row))\.tsx/u,
        );
        if (initial.has(file) || entry === './ki-popover') {
          expect(module).not.toMatch(
            /\/\/ src\/(?:composite-sheet-window|deferred-sheet-layout)\.tsx/u,
          );
        }
      }
    }
    const [output] = bundleNativeEntry(entry).outputFiles;
    expect(caps[entry]).toBeLessThanOrEqual(measureGzipSize(output.contents) + 64);
  },
);
