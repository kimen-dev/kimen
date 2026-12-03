import { expect, it } from 'vitest';
import { bundleNativeEntry } from './size.mjs';

it.each(['./ki-dialog', './ki-drawer', './ki-popover', './ki-toast', './ki-tooltip'])(
  'keeps FAB presentation and entry observation out of the %s production bundle',
  (entry) => {
    const bundle = bundleNativeEntry(entry).outputFiles[0].text;
    expect(bundle).not.toContain('onPresentationChange');
    expect(bundle).not.toContain('.cancel()');
  },
);
