import { expect, it } from 'vitest';
import { bundleNativeEntry } from './size.mjs';

// This same-territory alias is only used by exact subdivision validation.
const exactSubdivisionMarker = 'frgua';

it.each(['./ki-calendar', './ki-date-picker', './genui', './genui/all'])(
  'keeps the exact subdivision table out of the default %s consumer bundle',
  (entry) => {
    const [bundle] = bundleNativeEntry(entry).outputFiles;
    expect(bundle.text).not.toContain(exactSubdivisionMarker);
  },
);

it('ships the exact table through the opt-in consumer entry', () => {
  const [bundle] = bundleNativeEntry('./locale-subdivisions').outputFiles;
  expect(bundle.text).toContain(exactSubdivisionMarker);
  expect(bundle.text).toContain('registerLocaleSubdivisions');
});
