// The visual-baselines workflow regenerates the committed linux baselines that
// the visual gate audits (visual-gate.test.mjs). It reads only workflows, so a
// workflow-only pull request runs it (scripts/run-infra-tests.mjs --workflows).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { RELEASE_BROWSER_ENGINES } from '../release/compose-gate-evidence.mjs';

const readWorkflow = (name) =>
  readFile(new URL(`../../.github/workflows/${name}`, import.meta.url), 'utf8');

// The engines the release matrix checks and the engines the baselines
// workflow regenerates are one list: an engine in the first and not in the
// second has nothing to compare its captures against.
test('the baselines workflow regenerates every engine the release matrix checks', async () => {
  const [baselines, release] = await Promise.all([
    readWorkflow('visual-baselines.yml'),
    readWorkflow('release.yml'),
  ]);
  const matrixEngines = (workflow) =>
    /^ {8}engine: \[([^\]]+)\]$/mu
      .exec(workflow)?.[1]
      .split(',')
      .map((engine) => engine.trim());

  assert.deepEqual(matrixEngines(release), [...RELEASE_BROWSER_ENGINES]);
  assert.deepEqual(matrixEngines(baselines), [...RELEASE_BROWSER_ENGINES]);
  // Each job captures with its own engine and uploads under its own name.
  assert.match(baselines, /^ {10}KIMEN_BROWSER_ENGINE: \$\{\{ matrix\.engine \}\}$/mu);
  assert.match(baselines, /playwright install --with-deps "\$\{\{ matrix\.engine \}\}"/u);
  assert.match(baselines, /name: visual-baselines-linux-\$\{\{ matrix\.engine \}\}/u);
});

test('the regeneration job budgets time for the complete Firefox run', async () => {
  const workflow = await readWorkflow('visual-baselines.yml');

  assert.match(workflow, /^ {2}regenerate:\n(?: {4}[^\n]*\n)* {4}timeout-minutes: 70$/mu);
});

test('the baselines workflow regenerates and then rechecks both visual suites', async () => {
  const workflow = await readWorkflow('visual-baselines.yml');
  const executableLines = workflow
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('#'))
    .join('\n');

  // vitest declares `--update [type]`: a space-separated value would consume
  // the `.visual.` file filter as the update type and update nothing.
  assert.doesNotMatch(executableLines, /--update(?!=)[ \t]/);
  const passes = [
    ...executableLines.matchAll(
      /^ {10}pnpm --filter @kimen\/(elements|animation) exec vitest run\n {10}--config vitest\.browser\.config\.ts (.+)$/gmu,
    ),
  ];
  assert.deepEqual(
    passes.map(([, project, args]) => [project, args]),
    [
      ['elements', '--update=all .visual.'],
      ['animation', '--update=all .visual.'],
      ['elements', '.visual.'],
      ['animation', '.visual.'],
    ],
  );
  const build = executableLines.indexOf('run: pnpm exec nx run-many -t build');
  const prepare = executableLines.indexOf(
    'run: pnpm --filter @kimen/elements exec node scripts/ssr-probe.mjs --prepare-browser',
  );
  const [capture, verify] = passes.filter(([, project]) => project === 'elements');
  assert.ok(
    build >= 0 && build < prepare && prepare < capture.index && capture.index < verify.index,
    'the job must prepare built SSR fixtures before both Elements Vitest runs',
  );
});
