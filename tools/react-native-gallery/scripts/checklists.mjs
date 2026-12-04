import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const deviceOutcome =
  /\b(?:device|hardware|voiceover|talkback|screen.reader|full keyboard|d-pad|actual speech|(?:font|text)[ -]scal(?:e|ing))\b|\b200\s*%/iu;

export function deviceChecks(tag, traceability, workspace) {
  const checks = new Map();
  for (const { matrix, heading, spec } of traceability) {
    const source = readFileSync(join(workspace, 'specs', matrix, 'spec.md'), 'utf8');
    const section = source.split(/^### /mu).find((part) => part.startsWith(`${heading}\n`));
    if (!section)
      throw new Error(`Missing device checklist source for ${tag}: ${matrix} / ${heading}`);
    for (const [, scenario, outcome] of section.matchAll(
      /^\| (S\d+) \| (?:Adapted|Applies) \| (.+) \|$/gmu,
    )) {
      if (!deviceOutcome.test(outcome)) continue;
      const id = `${spec} ${scenario}`;
      checks.set(id, { id, outcome: outcome.replaceAll('`', '') });
    }
  }
  return [...checks.values()];
}
