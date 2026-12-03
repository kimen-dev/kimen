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

// These are the six bgOverlap selectors reported by Chromium in round 3.
// The cited spec mounts this same block and measures the SVG paint at each label.
const processDiagram = {
  file: 'packages/elements/src/components/ki-diagram/usage/examples.md',
  block: 1,
  rule: 'color-contrast',
  check: 'bgOverlap',
  coveredBy:
    'packages/elements/src/components/ki-diagram/ki-diagram.browser.spec.ts — S1: meets 4.5:1 on the published process diagram fills and edge halos',
};

const diagramLabels = [
  ['text[x="72"]', 'Order sits on its rectangle fill.'],
  ['text[x="224"]', 'Ready? sits on its decision diamond fill.'],
  ['text[y="42"]', 'Ship sits on its rectangle fill.'],
  ['text[y="114"]', 'Repair sits on its rectangle fill.'],
  ['text[y="60"]', 'Yes overlaps the connecting edge and is painted over its own stroke halo.'],
  ['text[y="96"]', 'No overlaps the connecting edge and is painted over its own stroke halo.'],
] as const;

export const axeKnownFindings: readonly AxeKnownFinding[] = diagramLabels.map(
  ([selector, justification]) => ({
    ...processDiagram,
    selector: [['ki-diagram', selector]],
    justification,
  }),
);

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
