import type axe from 'axe-core';

export interface ExampleLocation {
  file: string;
  block: number;
}

export interface AxeKnownFinding extends ExampleLocation {
  rule: 'color-contrast';
  check: 'bgGradient' | 'bgOverlap';
  selector: axe.UnlabelledFrameSelector;
  justification: string;
  coveredBy: string;
}

interface AxeFinding {
  key: string;
  target: axe.UnlabelledFrameSelector;
}

// Add a reproduced example finding only after verifying that the cited test
// covers its exact colour pair or overlap. Current evidence has no such entry.
export const axeKnownFindings: readonly AxeKnownFinding[] = [];

export function reviewAxeFindings(
  location: ExampleLocation | undefined,
  findings: readonly AxeFinding[],
  reviewed: readonly AxeKnownFinding[] = axeKnownFindings,
): { unresolved: AxeFinding[]; stale: AxeKnownFinding[] } {
  const entries = location
    ? reviewed.filter(({ file, block }) => file === location.file && block === location.block)
    : [];
  const matches = (entry: AxeKnownFinding, finding: AxeFinding): boolean =>
    finding.key === `${entry.rule}/${entry.check}` &&
    JSON.stringify(finding.target) === JSON.stringify(entry.selector);
  return {
    unresolved: findings.filter((finding) => !entries.some((entry) => matches(entry, finding))),
    stale: entries.filter((entry) => !findings.some((finding) => matches(entry, finding))),
  };
}
