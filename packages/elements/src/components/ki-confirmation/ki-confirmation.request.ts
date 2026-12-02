import type { DecisionRequest } from './ki-confirmation.decision';
import { hasText } from './ki-confirmation.decision';

export { hasText, isDecisionAvailable, canReportDecision } from './ki-confirmation.decision';

export function warnIfDecisionLabelsMissing({
  state = 'pending',
  approveLabel,
  denyLabel,
}: DecisionRequest): void {
  if (
    process.env.NODE_ENV === 'development' &&
    state === 'pending' &&
    (!hasText(approveLabel) || !hasText(denyLabel))
  ) {
    console.warn('[Kimen] A pending ki-confirmation needs both approve-label and deny-label.');
  }
}
