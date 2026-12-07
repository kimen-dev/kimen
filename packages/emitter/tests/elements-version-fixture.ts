import { catalogData } from '@kimen/catalog';
import { expect } from 'vitest';

export function withFixtureElementsVersion(output: string, suffix: ')' | '.\n'): string {
  const stamp = `; elements ${catalogData.elementsVersion}${suffix}`;
  expect(output).toContain(stamp);
  // The byte fixtures were recorded with this version of the elements stamp.
  return output.replace(stamp, `; elements 0.9.0${suffix}`);
}
