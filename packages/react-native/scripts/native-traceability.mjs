import { globSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import discovery from '../native-test-discovery.json' with { type: 'json' };

import { nativeRoot, workspace } from './shared-logic.mjs';

const skippedNames = new Set(['xdescribe', 'xit', 'xtest']);
const focusedNames = new Set(['fdescribe', 'fit']);
const jestNames = new Set(['describe', 'it', 'test', ...skippedNames, ...focusedNames]);

function jestCalls(source) {
  const options = { noLib: true, noResolve: true, types: [] };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = (file) => (file === source.fileName ? source : undefined);
  const checker = ts.createProgram([source.fileName], options, host).getTypeChecker();
  const imports = new Map();
  const namespaces = new Set();
  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier) ||
      statement.moduleSpecifier.text !== '@jest/globals'
    )
      continue;
    const bindings = statement.importClause?.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) namespaces.add(bindings);
    if (bindings && ts.isNamedImports(bindings)) {
      for (const binding of bindings.elements) {
        const name = binding.propertyName?.text ?? binding.name.text;
        if (jestNames.has(name)) imports.set(binding, name);
      }
    }
  }
  return (expression) => {
    const members = [];
    let root = expression;
    for (;;) {
      if (ts.isCallExpression(root) || ts.isParenthesizedExpression(root)) {
        root = root.expression;
      } else if (ts.isTaggedTemplateExpression(root)) {
        root = root.tag;
      } else if (ts.isPropertyAccessExpression(root)) {
        members.unshift(root.name.text);
        root = root.expression;
      } else if (
        ts.isElementAccessExpression(root) &&
        ts.isStringLiteralLike(root.argumentExpression)
      ) {
        members.unshift(root.argumentExpression.text);
        root = root.expression;
      } else {
        break;
      }
    }
    if (!ts.isIdentifier(root)) return null;
    const symbol = checker.getSymbolAtLocation(root);
    const declaration = symbol?.declarations?.[0];
    const name = !symbol
      ? root.text
      : namespaces.has(declaration)
        ? members.shift()
        : imports.get(declaration);
    return jestNames.has(name) ? { name, members } : null;
  };
}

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
  const identify = jestCalls(source);
  let focused = false;
  function visit(node) {
    if (ts.isCallExpression(node)) {
      const call = identify(node.expression);
      if (call) {
        const { name, members } = call;
        if (skippedNames.has(name) || members.includes('skip') || members.includes('todo')) return;
        if (focusedNames.has(name) || members.includes('only')) {
          focused = true;
          return;
        }
        const [title, run] = node.arguments;
        if ((name === 'it' || name === 'test') && run && title && ts.isStringLiteralLike(title)) {
          const prefix = /^(?:S\d+(?:\s+|$))+/u.exec(title.text)?.[0] ?? '';
          for (const id of prefix.matchAll(/\bS\d+\b/gu)) ids.add(id[0]);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return { spec, tags, ids: focused ? new Set() : ids };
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
  requireEvidence(tests, null, '277-react-native-foundation', ['S3', 'S4', 'S5', 'S6', 'S8']);
}
