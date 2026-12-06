import { execFileSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { nativeSpecForPath } from '../../../scripts/lib/native-spec-path.mjs';
import discovery from '../native-test-discovery.json' with { type: 'json' };

import { checkDirectJestRegistration } from './jest-registration.mjs';
import { nativeRoot, workspace } from './shared-logic.mjs';

export function testEvidence(text, results) {
  const specs = new Set();
  const tags = [];
  for (const comment of ts.getLeadingCommentRanges(text, 0) ?? []) {
    if (comment.kind !== ts.SyntaxKind.SingleLineCommentTrivia) continue;
    const marker = /^\/\/ @(spec|native):([\w-]+)\s*$/u.exec(text.slice(comment.pos, comment.end));
    if (marker?.[1] === 'spec') specs.add(marker[2]);
    if (marker?.[1] === 'native' && marker[2].startsWith('ki-')) tags.push(marker[2]);
  }
  const idsBySpec = new Map([...specs].map((spec) => [spec, new Set()]));
  const soleSpec = specs.size === 1 ? [...specs][0] : undefined;
  for (const { failing, status, title } of results) {
    if (status !== 'passed' || failing === true) continue;
    const prefix = /^(?:(?:\[\d{3} S\d+\]|S\d+)(?:\s+|$))+/u.exec(title)?.[0] ?? '';
    for (const [, number, qualified, bare] of prefix.matchAll(/\[(\d{3}) (S\d+)\]|(S\d+)/gu)) {
      if (bare) {
        idsBySpec.get(soleSpec)?.add(bare);
      } else {
        const matches = [...specs].filter((spec) => spec.startsWith(`${number}-`));
        if (matches.length === 1) idsBySpec.get(matches[0]).add(qualified);
      }
    }
  }
  return { tags, idsBySpec };
}

export function requireEvidence(tests, tag, spec, ids) {
  const matching = tests.filter((test) => tag === null || test.tags.includes(tag));
  const missing = ids.filter((id) => !matching.some((test) => test.idsBySpec.get(spec)?.has(id)));
  if (missing.length)
    throw new Error(`${tag ?? 'platform'} ${spec} requires native tests for ${missing.join(', ')}`);
}

export function requireCompleteSuite(path, results) {
  const omitted = results.filter(({ failing, status }) => status !== 'passed' || failing);
  if (omitted.length)
    throw new Error(
      `Native Jest did not execute every test normally in ${path}: ${omitted.map(({ fullName }) => fullName).join(', ')}`,
    );
}

function scenarioIds(source) {
  return [...source.matchAll(/^\s*# (S\d+)\s*$/gmu)].map((match) => match[1]).sort();
}

function verifyMatrix({ matrix, heading, spec }) {
  const read = (file) => readFileSync(join(workspace, 'specs', file), 'utf8');
  const sections = read(`${matrix}/spec.md`).split(/^### /mu);
  const section = sections.find((part) => part.startsWith(`${heading}\n`));
  if (!section) throw new Error(`Missing native matrix heading ${heading} in ${matrix}`);
  const rows = [...section.matchAll(/^\| (S\d+) \| (Applies|Adapted|Not applicable) \| .+ \|$/gmu)];
  const all = scenarioIds(read(`${spec}/feature.feature`));
  if (JSON.stringify(rows.map((match) => match[1]).sort()) !== JSON.stringify(all)) {
    throw new Error(`${heading} must account for every scenario in ${spec}`);
  }
  return rows.filter((match) => match[2] !== 'Not applicable').map((match) => match[1]);
}

export function nativeTestPaths(root = nativeRoot) {
  return globSync(discovery.pattern, { cwd: root, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)));
}

function runJest(root) {
  const temp = mkdtempSync(join(tmpdir(), 'kimen-native-traceability-'));
  const output = join(temp, 'results.json');
  try {
    execFileSync('bash', ['tests/test-note-layout.sh', '--json', '--outputFile', output], {
      cwd: root,
      stdio: 'inherit',
    });
    const report = JSON.parse(readFileSync(output, 'utf8'));
    if (!report.success) throw new Error('Native Jest did not pass');
    const reported = report.testResults.reduce(
      (count, suite) => count + suite.assertionResults.length,
      0,
    );
    if (reported !== report.numTotalTests)
      throw new Error('Native Jest did not report every registered test');
    return report.testResults;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

export function checkNativeTraceability(manifest) {
  const root = realpathSync(nativeRoot);
  const sources = nativeTestPaths(root).map((path) => {
    const file = join(root, path);
    const text = readFileSync(file, 'utf8');
    checkDirectJestRegistration(text, file);
    return { path, text };
  });
  const reports = new Map(runJest(root).map((suite) => [relative(root, suite.name), suite]));
  const missing = sources.filter(({ path }) => !reports.has(path)).map(({ path }) => path);
  if (missing.length) {
    throw new Error(`Native Jest did not report expected suites: ${missing.join(', ')}`);
  }
  const tests = sources.map(({ path, text }) => {
    const { assertionResults } = reports.get(path);
    requireCompleteSuite(path, assertionResults);
    return testEvidence(text, assertionResults);
  });
  for (const [tag, { status, traceability }] of Object.entries(manifest)) {
    if (status !== 'landed') continue;
    if (!traceability?.length) throw new Error(`${tag} lacks native applicability metadata`);
    for (const matrix of traceability)
      requireEvidence(tests, tag, matrix.spec, verifyMatrix(matrix));
  }
  for (const feature of globSync('specs/*/feature.feature', { cwd: workspace })) {
    const spec = nativeSpecForPath(feature);
    // The Expo gallery owns a separate Jest project under tools.
    if (spec && spec !== '295-react-native-expo-gallery') {
      requireEvidence(
        tests,
        null,
        spec,
        scenarioIds(readFileSync(join(workspace, feature), 'utf8')),
      );
    }
  }
}
