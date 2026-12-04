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
  function memberName(expression) {
    if (ts.isStringLiteralLike(expression)) return expression.text;
    if (!ts.isIdentifier(expression)) return undefined;
    const declaration = checker.getSymbolAtLocation(expression)?.declarations?.[0];
    if (
      declaration &&
      ts.isVariableDeclaration(declaration) &&
      declaration.parent.flags & ts.NodeFlags.Const &&
      declaration.initializer &&
      ts.isStringLiteralLike(declaration.initializer)
    )
      return declaration.initializer.text;
    return undefined;
  }

  function resolve(expression, members = [], seen = new Set()) {
    if (
      ts.isCallExpression(expression) ||
      ts.isParenthesizedExpression(expression) ||
      ts.isAsExpression(expression) ||
      ts.isSatisfiesExpression(expression) ||
      ts.isTypeAssertionExpression(expression) ||
      ts.isNonNullExpression(expression)
    )
      return resolve(expression.expression, members, seen);
    if (ts.isTaggedTemplateExpression(expression)) return resolve(expression.tag, members, seen);
    if (ts.isPropertyAccessExpression(expression))
      return resolve(expression.expression, [expression.name.text, ...members], seen);
    if (ts.isElementAccessExpression(expression)) {
      const member = memberName(expression.argumentExpression);
      return resolve(expression.expression, [member, ...members], seen);
    }
    if (!ts.isIdentifier(expression)) return null;

    const symbol = checker.getSymbolAtLocation(expression);
    const declaration = symbol?.declarations?.[0];
    if (!symbol) return { name: expression.text, members };
    if (namespaces.has(declaration))
      return {
        name: members[0],
        members: members.slice(1),
        namespace: true,
        unresolved: members.length > 0 && members[0] === undefined,
      };
    if (imports.has(declaration)) return { name: imports.get(declaration), members };
    if (!declaration || seen.has(declaration)) return null;
    seen.add(declaration);

    if (ts.isVariableDeclaration(declaration) && declaration.initializer)
      return resolve(declaration.initializer, members, seen);
    if (
      ts.isBindingElement(declaration) &&
      !declaration.dotDotDotToken &&
      ts.isObjectBindingPattern(declaration.parent)
    ) {
      let binding = declaration;
      let owner = binding.parent.parent;
      while (ts.isBindingElement(binding) && ts.isObjectBindingPattern(binding.parent)) {
        const name = binding.propertyName ?? binding.name;
        if (ts.isComputedPropertyName(name)) members = [memberName(name.expression), ...members];
        else if (ts.isIdentifier(name) || ts.isStringLiteralLike(name))
          members = [name.text, ...members];
        else return null;
        owner = binding.parent.parent;
        binding = owner;
      }
      if (ts.isVariableDeclaration(owner) && owner.initializer)
        return resolve(owner.initializer, members, seen);
    }
    return null;
  }

  function identify(expression) {
    const call = resolve(expression);
    if (!call) return null;
    const dynamic = call.unresolved || call.members.includes(undefined);
    if (dynamic && (call.namespace || jestNames.has(call.name)))
      throw new Error(`${source.fileName}: use a static Jest registration member`);
    return jestNames.has(call.name) ? call : null;
  }

  return identify;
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
    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
      node.operatorToken.kind <= ts.SyntaxKind.LastAssignment &&
      (identify(node.left) || identify(node.right))
    ) {
      throw new Error(`${file}: use a declaration for a Jest registration alias`);
    }
    if (ts.isCallExpression(node)) {
      const call = identify(node.expression);
      if (call) {
        const { name, members } = call;
        const [title, run] = node.arguments;
        if (
          (name === 'describe' || name === 'xdescribe' || name === 'fdescribe') &&
          run &&
          title &&
          ts.isStringLiteralLike(title) &&
          !ts.isArrowFunction(run) &&
          !ts.isFunctionExpression(run)
        )
          throw new Error(`${file}: use an inline Jest suite callback for traceability`);
        if (skippedNames.has(name) || members.includes('skip') || members.includes('todo')) return;
        if (focusedNames.has(name) || members.includes('only')) {
          focused = true;
          return;
        }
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
