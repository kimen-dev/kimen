import { expect } from '@jest/globals';

export function expectNoDiagnostics(warnings: readonly unknown[], errors: readonly unknown[]) {
  expect({ warnings, errors }).toEqual({ warnings: [], errors: [] });
}
