import { expect, it } from 'vitest';
import { bundleNativeEntry } from './size.mjs';

it('keeps required glyph registrations in a production consumer bundle', () => {
  for (const [entry, glyphs] of [
    ['./ki-details', ['chevron-down', 'chevron-up']],
    ['./ki-stepper', ['chevron-down', 'chevron-up', 'check', 'circle-alert']],
  ]) {
    const { outputFiles } = bundleNativeEntry(entry);
    for (const glyph of glyphs) expect(outputFiles[0].text).toContain(`"${glyph}",`);
    expect(outputFiles[0].text).not.toContain('chevrons-up-down');
  }
});
