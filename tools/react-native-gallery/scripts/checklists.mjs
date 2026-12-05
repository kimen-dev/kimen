import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const explicitDeviceCheck = /^\*\*Device check\.\*\*\s+/u;
export function deviceChecks(tag, traceability, workspace, states, declarations = {}) {
  const checks = new Map();
  const available = new Set(states.map(({ id }) => id));
  for (const { matrix, heading, spec } of traceability) {
    const source = readFileSync(join(workspace, 'specs', matrix, 'spec.md'), 'utf8');
    const section = source.split(/^### /mu).find((part) => part.startsWith(`${heading}\n`));
    if (!section)
      throw new Error(`Missing device checklist source for ${tag}: ${matrix} / ${heading}`);
    for (const [, scenario, outcome] of section.matchAll(
      /^\| (S\d+) \| (?:Adapted|Applies) \| (.+) \|$/gmu,
    )) {
      const id = `${spec} ${scenario}`;
      if (!Object.hasOwn(declarations, id)) continue;
      const required = declarations[id];
      if (!required.length || required.some((state) => !available.has(state))) {
        throw new Error(
          `${tag}: ${id} requires rendered state ${required.join(', ') || '(unspecified)'}`,
        );
      }
      const instruction = outcome.replace(explicitDeviceCheck, '').replaceAll('`', '');
      checks.set(id, { id, outcome: instruction, states: required });
    }
  }
  for (const id of Object.keys(declarations)) {
    if (!checks.has(id)) throw new Error(`${tag}: ${id} has no applicable matrix row`);
  }
  return [...checks.values()];
}
