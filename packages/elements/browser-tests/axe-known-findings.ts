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

export const axeKnownFindings: readonly AxeKnownFinding[] = [
  {
    file: 'packages/elements/src/components/ki-kbd/usage/examples.md',
    block: 1,
    rule: 'color-contrast',
    check: 'nonBmp',
    selector: [['ki-kbd', 'span[aria-hidden="true"]']],
    justification:
      'Axe skips the stand-alone Command glyph. The glyph inherits the keycap ink, which the token sweep measures at 4.5:1 against the keycap fill.',
    coveredBy:
      'packages/tokens/scripts/check-contrast.mjs — componentPairs and evaluateContext sweep --ki-kbd-cap-fg against --ki-kbd-cap-bg',
  },
];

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
