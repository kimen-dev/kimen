// @spec:291-html-doc-examples
import { expect, it } from 'vitest';
import { type AxeKnownFinding, reviewAxeFindings } from '../browser-tests/axe-known-findings';

const location = {
  file: 'packages/elements/src/components/ki-button/usage/examples.md',
  block: 1,
};
const reviewed: AxeKnownFinding = {
  ...location,
  rule: 'color-contrast',
  check: 'bgGradient',
  selector: [['ki-button', 'button[part="button"]']],
  justification: 'Test fixture for a reviewed finding.',
  coveredBy: 'packages/tokens/scripts/check-contrast.test.mjs',
};
const match = { key: 'color-contrast/bgGradient', target: reviewed.selector };

it('S3: excuses only the exact block, rule, check, and axe selector', () => {
  const differentRule = { ...match, key: 'other-rule/bgGradient' };
  const differentCheck = { ...match, key: 'color-contrast/bgOverlap' };
  const differentSelector = { ...match, target: ['ki-button,button[part="button"]'] };
  const violation = { ...match, key: 'color-contrast' };
  const findings = [match, differentRule, differentCheck, differentSelector, violation];

  expect(reviewAxeFindings(location, findings, [reviewed])).toEqual({
    unresolved: [differentRule, differentCheck, differentSelector, violation],
    stale: [],
  });
  expect(reviewAxeFindings({ ...location, block: 2 }, [match], [reviewed]).unresolved).toEqual([
    match,
  ]);
  expect(
    reviewAxeFindings({ ...location, file: 'another.md' }, [match], [reviewed]).unresolved,
  ).toEqual([match]);
  expect(reviewAxeFindings(undefined, [match], [reviewed]).unresolved).toEqual([match]);
});

it('S3: reports a stale entry when its finding no longer matches the block', () => {
  const remaining = { ...match, key: 'color-contrast/bgOverlap' };

  expect(reviewAxeFindings(location, [remaining], [reviewed])).toEqual({
    unresolved: [remaining],
    stale: [reviewed],
  });
});
