import { afterEach, beforeEach, expect, jest } from '@jest/globals';
import { cleanup } from '@testing-library/react-native';

let warning: jest.SpiedFunction<typeof console.warn>;
let error: jest.SpiedFunction<typeof console.error>;
beforeEach(() => {
  jest.useFakeTimers();
  warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(async () => {
  try {
    await cleanup();
    expect({ warnings: warning.mock.calls, errors: error.mock.calls }).toEqual({
      warnings: [],
      errors: [],
    });
  } finally {
    jest.useRealTimers();
    jest.restoreAllMocks();
  }
});
