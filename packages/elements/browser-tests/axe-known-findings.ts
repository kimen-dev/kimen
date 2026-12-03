import type axe from 'axe-core';

export interface ExampleLocation {
  file: string;
  block: number;
}

export interface AxeKnownFinding extends ExampleLocation {
  rule: string;
  /** Axe's message key for an incomplete result. Omit for a violation. */
  check?: string;
  selector: axe.UnlabelledFrameSelector;
  justification: string;
  coveredBy: string;
}

export interface AxeFinding {
  key: string;
  target: axe.UnlabelledFrameSelector;
}

export const axeKnownFindings: readonly AxeKnownFinding[] = [];

export function axeFindingKey(rule: string, check?: string): string {
  return check === undefined ? rule : `${rule}/${check}`;
}

export function reviewAxeFindings<Finding extends AxeFinding>(
  location: ExampleLocation | undefined,
  findings: readonly Finding[],
  reviewed: readonly AxeKnownFinding[] = axeKnownFindings,
): { unresolved: Finding[]; stale: AxeKnownFinding[] } {
  const entries = location
    ? reviewed.filter(({ file, block }) => file === location.file && block === location.block)
    : [];
  const matches = (entry: AxeKnownFinding, finding: AxeFinding): boolean =>
    finding.key === axeFindingKey(entry.rule, entry.check) &&
    JSON.stringify(finding.target) === JSON.stringify(entry.selector);
  return {
    unresolved: findings.filter((finding) => !entries.some((entry) => matches(entry, finding))),
    stale: entries.filter((entry) => !findings.some((finding) => matches(entry, finding))),
  };
}
