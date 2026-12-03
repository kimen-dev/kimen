// @spec:229-ki-test-results
import { expect, it } from 'vitest';
import { readSuites, readSummary, summarize } from './ki-test-results.model';

it('observes only valid statuses and orders failures without mutating supplied suites', () => {
  const supplied = [
    { name: 'B', tests: [{ name: 'skipped', status: 'skipped' }] },
    {
      name: 'A',
      duration: 4,
      tests: [
        { name: 'pass', status: 'passed' },
        { name: 'invalid', status: 'FAIL' },
        { name: 'failure', status: 'failed', error: { message: '<b>literal</b>', received: 10 } },
      ],
    },
  ];
  const suites = readSuites(JSON.stringify(supplied));
  expect(suites.map(({ name }) => name)).toEqual(['A', 'B']);
  expect(suites[0]?.tests.map(({ name }) => name)).toEqual(['failure', 'pass']);
  expect(suites[0]?.tests[0]?.error).toEqual({ message: '<b>literal</b>' });
  expect(summarize(suites)).toEqual({ passed: 1, failed: 1, skipped: 1, duration: 4 });
  expect(readSummary('{"passed":1,"failed":0,"skipped":0}')).toEqual({
    passed: 1,
    failed: 0,
    skipped: 0,
  });
  expect(readSummary('{"passed":-1,"failed":0,"skipped":0}')).toBeUndefined();
  expect(supplied[1]?.tests[0]?.name).toBe('pass');
});

it.each([
  {
    name: 'no timing',
    suites: [{ name: 'Chart', tests: [{ name: 'Pass', status: 'passed' }] }],
    duration: undefined,
  },
  {
    name: 'zero test timing',
    suites: [{ name: 'Chart', tests: [{ name: 'Pass', status: 'passed', duration: 0 }] }],
    duration: 0,
  },
  {
    name: 'zero suite timing takes precedence',
    suites: [
      { name: 'Chart', duration: 0, tests: [{ name: 'Pass', status: 'passed', duration: 6 }] },
    ],
    duration: 0,
  },
  {
    name: 'mixed suite and test timing',
    suites: [
      {
        name: 'Chart',
        tests: [
          { name: 'Pass', status: 'passed' },
          { name: 'Pass again', status: 'passed', duration: 6 },
        ],
      },
      { name: 'Table', duration: 4, tests: [{ name: 'Pass', status: 'passed', duration: 3 }] },
    ],
    duration: 10,
  },
  {
    name: 'fractional suite subtotals',
    suites: [
      { name: 'Chart', duration: 0.1, tests: [{ name: 'Pass', status: 'passed', duration: 0.07 }] },
      {
        name: 'Table',
        tests: [
          { name: 'Pass', status: 'passed', duration: 0.2 },
          { name: 'Pass again', status: 'passed', duration: 0.3 },
        ],
      },
    ],
    duration: 0.6,
  },
])('S6: computes duration from $name', ({ suites, duration }) => {
  const summary = summarize(readSuites(suites));
  if (duration === undefined) {
    expect(summary).not.toHaveProperty('duration');
  } else {
    expect(summary.duration).toBe(duration);
  }
});
