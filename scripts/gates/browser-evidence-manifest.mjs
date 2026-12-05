// @spec:018-project-integrity-hardening#S13
import { glob, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { RELEASE_BROWSER_ENGINES } from '../release/compose-gate-evidence.mjs';
import {
  checkExpectedBrowserFiles,
  countExecutedTests,
  scenarioIds,
} from './check-browser-execution.mjs';

const all = RELEASE_BROWSER_ENGINES;
const chromium = ['chromium'];
const browserTests = (name) => `packages/${name}/browser-tests/**/*.browser.spec.{ts,tsx}`;
const suitePlans = [
  [
    'elements',
    all,
    [browserTests('elements'), 'packages/elements/src/components/ki-*/**/*.browser.spec.{ts,tsx}'],
  ],
  ['animation', all, [browserTests('animation')]],
  ['wrapper:react', chromium, ['packages/react/tests/**/*.browser.spec.{ts,tsx}']],
  ['wrapper:vue', chromium, ['packages/vue/tests/**/*.browser.spec.ts']],
  ['catalog', chromium, [browserTests('catalog'), browserTests('adapter-a2ui')]],
  ['adapter-mcp-apps', chromium, [browserTests('adapter-mcp-apps')]],
  ['mcp-server', chromium, ['packages/mcp-server/tests/animation-browser.spec.ts']],
];

const overlay = 'packages/elements/browser-tests/overlay-arrow-seam.browser.spec.ts';
const ssrPilot = 'packages/elements/browser-tests/ssr-badge.browser.spec.ts';

function testName(ts, expression) {
  if (ts.isIdentifier(expression)) return expression.text;
  if (ts.isPropertyAccessExpression(expression) || ts.isCallExpression(expression)) {
    return testName(ts, expression.expression);
  }
  return '';
}

function titleText(ts, node) {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isTemplateExpression(node)) {
    return [node.head.text, ...node.templateSpans.map(({ literal }) => literal.text)].join(' ');
  }
  return '';
}

function literalExclusionReasons(ts, call) {
  const reasons = new Set();
  let dynamic = false;
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      if (node.expression.text === 'markBrowserNotApplicable') {
        const reason = node.arguments[1];
        if (reason && ts.isStringLiteralLike(reason)) reasons.add(reason.text);
        else dynamic = true;
      } else if (node.expression.text === 'requireForcedColorsQuery') {
        dynamic = true;
      }
    }
    ts.forEachChild(node, visit);
  }
  ts.forEachChild(call, visit);
  return !dynamic && reasons.size ? { reasons: [...reasons].sort() } : {};
}

function filePlan(ts, path, source) {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const scenarios = new Set();
  const cases = new Map();
  function visit(node) {
    // Scenario tables pass labels to parameterized tests and shared suite
    // helpers. Their labels still belong to this spec's expected evidence.
    if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) {
      const text = titleText(ts, node);
      if (/^(?:@spec:[\w#-]+\s+|\d+:?\s+)?\[?S[1-9][0-9]*\b/u.test(text)) {
        for (const id of scenarioIds(text)) scenarios.add(id);
      }
    }
    if (ts.isCallExpression(node) && node.arguments[0]) {
      const name = testName(ts, node.expression);
      const title = titleText(ts, node.arguments[0]);
      const ids = scenarioIds(title);
      if (['describe', 'suite', 'it', 'test'].includes(name)) {
        for (const id of ids) scenarios.add(id);
      }
      // Parameterized titles can have multiple variants, so their S-IDs are
      // checked even when an exact name cannot be determined from the source.
      if (
        ['it', 'test'].includes(name) &&
        ts.isIdentifier(node.expression) &&
        ts.isStringLiteralLike(node.arguments[0])
      ) {
        const exclusions = literalExclusionReasons(ts, node);
        if (ids.length || exclusions.reasons) cases.set(title, { title, ...exclusions });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return {
    path,
    copies: path === overlay ? 4 : 1,
    scenarios: [...scenarios].sort(),
    cases: [...cases.values()],
  };
}

export async function generateBrowserEvidenceManifest(root = process.cwd()) {
  const { default: ts } = await import('typescript');
  const workspace = await realpath(root);
  const suites = await Promise.all(
    suitePlans.map(async ([name, engines, patterns]) => {
      const files = [];
      // Take the independent inventory from the source tree. Vitest's report
      // cannot define its own expected inputs. Visual comparisons have their
      // own baseline inventory and evidence gate.
      for await (const path of glob(patterns, {
        cwd: workspace,
        exclude: ['**/*.visual*.browser.spec.{ts,tsx}'],
      })) {
        if (path === ssrPilot && process.env.KIMEN_SSR_PILOT !== '1') continue;
        files.push(relative(workspace, await realpath(join(workspace, path))));
      }
      if (!files.length) throw new Error(`no functional browser specs for ${name}`);
      const specs = await Promise.all(
        [...new Set(files)]
          .sort()
          .map(async (path) => filePlan(ts, path, await readFile(join(workspace, path), 'utf8'))),
      );
      return { name, engines, specs };
    }),
  );
  return { schemaVersion: 1, workspace, suites };
}

export function verifyBrowserSuite({ workspace, specs, engine, reports }) {
  const expected = { workspace, specs };
  if (reports.length === 1) return countExecutedTests(reports[0], 'vitest', engine, expected);
  let passed = 0;
  for (const report of reports) passed += countExecutedTests(report, 'vitest', engine);
  checkExpectedBrowserFiles(
    expected,
    reports.flatMap((report) => report.testResults),
  );
  return passed;
}

const reportFile = (name) =>
  `current-run.tsv.${name.replaceAll(':', '-').replaceAll('/', '-')}.json`;

export async function checkReleaseBrowserEvidence(manifest, directory) {
  if (manifest.schemaVersion !== 1 || !manifest.workspace || !Array.isArray(manifest.suites)) {
    throw new Error('invalid expected browser evidence manifest');
  }
  const artifacts = await readdir(directory);
  const results = [];
  const failures = [];
  for (const engine of all) {
    const shards = artifacts.filter((name) => name.startsWith(`gate-evidence-browser-${engine}-`));
    // The composer independently checks the exact shard indices and core
    // handoff. Here we verify the source inventory against every engine.
    for (const [suiteName, engines] of suitePlans) {
      if (!engines.includes(engine)) continue;
      const [suite, duplicate] = manifest.suites.filter(({ name }) => name === suiteName);
      if (!suite?.specs?.length || duplicate || !suite.engines.includes(engine)) {
        throw new Error(`missing or duplicated ${engine} ${suiteName} browser manifest`);
      }
      const sourceShards =
        suiteName === 'elements' ? shards : [`gate-evidence-browser-${engine}-${shards.length}`];
      try {
        const reports = await Promise.all(
          sourceShards.map(async (shard) => {
            const index = shard.split('-').at(-1);
            const id =
              suiteName === 'elements'
                ? `test-browser:${engine}:${index}/${shards.length}`
                : `test-browser-${suiteName}:${engine}`;
            const file = join(directory, shard, reportFile(id));
            return JSON.parse(await readFile(file, 'utf8'));
          }),
        );
        const count = verifyBrowserSuite({
          workspace: manifest.workspace,
          specs: suite.specs,
          engine,
          reports,
        });
        results.push(
          `${engine} ${suiteName}: verified ${suite.specs.length} spec files and ${count} executed tests`,
        );
      } catch (error) {
        failures.push(new Error(`${engine} ${suiteName}: ${error.message}`, { cause: error }));
      }
    }
  }
  if (failures.length)
    throw new AggregateError(failures, failures.map(({ message }) => message).join('\n'));
  return results;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [, , action, manifest, directory] = process.argv;
    if (action === 'generate' && manifest && !directory) {
      await writeFile(manifest, `${JSON.stringify(await generateBrowserEvidenceManifest())}\n`);
    } else if (action === 'check' && manifest && directory) {
      const results = await checkReleaseBrowserEvidence(
        JSON.parse(await readFile(manifest, 'utf8')),
        directory,
      );
      process.stdout.write(`${results.join('\n')}\n`);
    } else {
      throw new Error(
        'usage: browser-evidence-manifest.mjs generate <manifest> | check <manifest> <artifacts>',
      );
    }
  } catch (error) {
    process.stderr.write(`browser evidence manifest: ${error.message}\n`);
    process.exitCode = 1;
  }
}
