import { expect, it } from 'vitest';
import { canReportDecision } from './ki-confirmation.decision';

it('accepts only the live undecided request', () => {
  const request = {
    heading: 'Save draft?',
    action: 'save_draft',
    approveLabel: 'Save',
    denyLabel: 'Discard',
  };
  expect(canReportDecision(request, false, 1, 1)).toBe(true);
  expect(canReportDecision(request, false, 2, 1)).toBe(false);
  expect(canReportDecision(request, true, 1, 1)).toBe(false);
  expect(canReportDecision({ ...request, state: 'expired' }, false, 1, 1)).toBe(false);
});
