import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checklistExercise } from './device-exercises.mjs';

const explicitDeviceCheck = /^\*\*Device check\.\*\*\s+/u;
const deviceOutcome =
  /\b(?:device|hardware|voiceover|talkback|screen.reader|full keyboard|d-pad|actual speech|(?:font|text)[ -]scal(?:e|ing))\b|\b200\s*%/iu;

export function matrixRows(tag, traceability, workspace) {
  const rows = new Map();
  for (const { matrix, heading, spec } of traceability) {
    const source = readFileSync(join(workspace, 'specs', matrix, 'spec.md'), 'utf8');
    const section = source.split(/^### /mu).find((part) => part.startsWith(`${heading}\n`));
    if (!section)
      throw new Error(`Missing device checklist source for ${tag}: ${matrix} / ${heading}`);
    for (const [, scenario, status, outcome] of section.matchAll(
      /^\| (S\d+) \| (Adapted|Applies|Not applicable) \| (.+) \|$/gmu,
    )) {
      rows.set(`${spec} ${scenario}`, { status, outcome });
    }
  }
  return rows;
}

export function deviceChecks(tag, traceability, workspace, states, declarations = {}) {
  const rows = matrixRows(tag, traceability, workspace);
  const checks = [];
  const available = new Set(states.map(({ id }) => id));
  if (available.size !== states.length) throw new Error(`${tag}: duplicate example state IDs`);
  for (const [id, { status, outcome }] of rows) {
    if (status === 'Not applicable') continue;
    const required = declarations[id];
    if (!required && !explicitDeviceCheck.test(outcome) && !deviceOutcome.test(outcome)) continue;
    if (!required) throw new Error(`${tag}: ${id} requires a device example mapping`);
    if (!required.length || required.some((state) => !available.has(state))) {
      throw new Error(
        `${tag}: ${id} requires rendered state ${required.join(', ') || '(unspecified)'}`,
      );
    }
    const instruction = outcome.replace(explicitDeviceCheck, '').replaceAll('`', '');
    const exercises = required.map((state) => checklistExercise(tag, id, state));
    checks.push({ id, outcome: instruction, states: required, exercises });
  }
  for (const id of Object.keys(declarations)) {
    const row = rows.get(id);
    if (!row) throw new Error(`${tag}: ${id} has no applicability matrix row`);
    if (row.status === 'Not applicable')
      throw new Error(`${tag}: ${id} is not applicable on native. ${row.outcome}`);
  }
  return checks;
}
