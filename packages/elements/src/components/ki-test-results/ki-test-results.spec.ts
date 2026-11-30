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
