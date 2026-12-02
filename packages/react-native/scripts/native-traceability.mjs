import { globSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import discovery from '../native-test-discovery.json' with { type: 'json' };

import { nativeRoot, workspace } from './shared-logic.mjs';

export function testEvidence(text, file = 'test.tsx') {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const spec = [];
  const tags = [];
  for (const comment of ts.getLeadingCommentRanges(text, 0) ?? []) {
    if (comment.kind !== ts.SyntaxKind.SingleLineCommentTrivia) continue;
    const marker = /^\/\/ @(spec|native):([\w-]+)\s*$/u.exec(text.slice(comment.pos, comment.end));
    if (marker?.[1] === 'spec') spec.push(marker[2]);
    if (marker?.[1] === 'native' && marker[2].startsWith('ki-')) tags.push(marker[2]);
  }
  const ids = new Set();
  function visit(node) {
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(source);
      if (/^(?:describe|it|test)\.(?:skip|todo)(?:\.|$)/u.test(callee)) return;
      const [name, run] = node.arguments;
      if (['it', 'test'].includes(callee) && run && name && ts.isStringLiteralLike(name)) {
        const prefix = /^(?:S\d+(?:\s+|$))+/u.exec(name.text)?.[0] ?? '';
        for (const id of prefix.matchAll(/\bS\d+\b/gu)) ids.add(id[0]);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return { spec, tags, ids };
}

export function requireEvidence(tests, tag, spec, ids) {
  const matching = tests.filter(
    (test) => test.spec.includes(spec) && (tag === null || test.tags.includes(tag)),
  );
  const missing = ids.filter((id) => !matching.some((test) => test.ids.has(id)));
  if (missing.length)
    throw new Error(`${tag ?? 'platform'} ${spec} requires native tests for ${missing.join(', ')}`);
}

function verifyMatrix({ matrix, heading, spec }) {
  const read = (file) => readFileSync(join(workspace, 'specs', file), 'utf8');
  const sections = read(`${matrix}/spec.md`).split(/^### /mu);
  const section = sections.find((part) => part.startsWith(`${heading}\n`));
  if (!section) throw new Error(`Missing native matrix heading ${heading} in ${matrix}`);
  const rows = [...section.matchAll(/^\| (S\d+) \| (Applies|Adapted|Not applicable) \| .+ \|$/gmu)];
  const all = [...read(`${spec}/feature.feature`).matchAll(/^\s*# (S\d+)\s*$/gmu)]
    .map((match) => match[1])
    .sort();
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

export function checkNativeTraceability(manifest) {
  const tests = nativeTestPaths().map((file) =>
    testEvidence(readFileSync(join(nativeRoot, file), 'utf8'), file),
  );
  for (const [tag, { status, traceability }] of Object.entries(manifest)) {
    if (status !== 'landed') continue;
    if (!traceability?.length) throw new Error(`${tag} lacks native applicability metadata`);
    for (const matrix of traceability)
      requireEvidence(tests, tag, matrix.spec, verifyMatrix(matrix));
  }
  requireEvidence(tests, null, '277-react-native-foundation', ['S3', 'S4', 'S5', 'S6', 'S7', 'S8']);
}
