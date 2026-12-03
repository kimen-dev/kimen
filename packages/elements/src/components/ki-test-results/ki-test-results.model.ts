import { asRecord, nonNegativeNumber, readStructuredText } from '../../utils/structured-text';

/** Status of one completed test or a test that did not run. */
export type KiTestStatus = 'passed' | 'failed' | 'skipped';

/** Assertion details expressed as plain text. */
interface KiTestError {
  message: string;
  expected?: string;
  received?: string;
  stack?: string;
}

/** One test and its optional duration in milliseconds. */
interface KiTestResult {
  name: string;
  status: KiTestStatus;
  duration?: number;
  error?: KiTestError | string;
}

/** Named set of tests with an optional duration in milliseconds. */
export interface KiTestSuite {
  name: string;
  tests: readonly KiTestResult[];
  duration?: number;
}

/** Totals across the run with an optional duration in milliseconds. */
export interface KiTestSummary {
  passed: number;
  failed: number;
  skipped: number;
  duration?: number;
}

const priority = { failed: 0, passed: 1, skipped: 2 };

function readError(value: unknown): KiTestError | undefined {
  if (typeof value === 'string') return { message: value };
  const error = asRecord(value);
  if (!error || typeof error.message !== 'string') return undefined;
  const { message, expected, received, stack } = error;
  return {
    message,
    ...(typeof expected === 'string' ? { expected } : {}),
    ...(typeof received === 'string' ? { received } : {}),
    ...(typeof stack === 'string' ? { stack } : {}),
  };
}

function readTests(values: unknown[]): KiTestResult[] {
  return values
    .flatMap((value): KiTestResult[] => {
      const test = asRecord(value);
      if (!test) return [];
      const { name, status, duration } = test;
      if (
        typeof name !== 'string' ||
        (status !== 'passed' && status !== 'failed' && status !== 'skipped')
      ) {
        return [];
      }
      const error = readError(test.error);
      return [
        {
          name,
          status,
          ...(error ? { error } : {}),
          ...(nonNegativeNumber(duration) ? { duration } : {}),
        },
      ];
    })
    .sort((a, b) => priority[a.status] - priority[b.status]);
}

export function readSuites(value: unknown): KiTestSuite[] {
  const values = readStructuredText(value);
  if (!Array.isArray(values)) return [];
  return values
    .flatMap((entry: unknown): KiTestSuite[] => {
      const suite = asRecord(entry);
      if (!suite) return [];
      const { name, tests, duration } = suite;
      return typeof name === 'string' && Array.isArray(tests)
        ? [{ name, tests: readTests(tests), ...(nonNegativeNumber(duration) ? { duration } : {}) }]
        : [];
    })
    .sort(
      (a, b) => Number(b.tests[0]?.status === 'failed') - Number(a.tests[0]?.status === 'failed'),
    );
}

export function readSummary(value: unknown): KiTestSummary | undefined {
  const summary = asRecord(readStructuredText(value));
  if (!summary) return undefined;
  const { passed, failed, skipped, duration } = summary;
  if (!nonNegativeNumber(passed) || !nonNegativeNumber(failed) || !nonNegativeNumber(skipped)) {
    return undefined;
  }
  if (![passed, failed, skipped].every(Number.isSafeInteger)) return undefined;
  return { passed, failed, skipped, ...(nonNegativeNumber(duration) ? { duration } : {}) };
}

export function summarize(suites: readonly KiTestSuite[]): KiTestSummary {
  const summary: KiTestSummary = { passed: 0, failed: 0, skipped: 0 };
  for (const suite of suites) {
    if (suite.duration !== undefined) {
      summary.duration = (summary.duration ?? 0) + suite.duration;
    }
    for (const test of suite.tests) {
      summary[test.status] += 1;
      if (suite.duration === undefined && test.duration !== undefined) {
        summary.duration = (summary.duration ?? 0) + test.duration;
      }
    }
  }
  return summary;
}
