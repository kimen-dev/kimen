import { globSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import discovery from '../native-test-discovery.json' with { type: 'json' };

import { nativeRoot, workspace } from './shared-logic.mjs';

const skippedNames = new Set(['xdescribe', 'xit', 'xtest']);
const focusedNames = new Set(['fdescribe', 'fit']);
const jestNames = new Set(['describe', 'it', 'test', ...skippedNames, ...focusedNames]);
const suiteNames = new Set(['describe', 'xdescribe', 'fdescribe']);
const globalNamespaces = new Set(['global', 'globalThis']);
const jestMembers = new Set(['each', 'skip', 'only', 'todo', 'concurrent', 'failing']);

const wraps = (node) =>
  ts.isParenthesizedExpression(node) ||
  ts.isAsExpression(node) ||
  ts.isSatisfiesExpression(node) ||
  ts.isTypeAssertionExpression(node) ||
  ts.isNonNullExpression(node);

function staticBinding(name) {
  return (
    ts.isIdentifier(name) ||
    (ts.isObjectBindingPattern(name) &&
      name.elements.every(
        (binding) => !binding.dotDotDotToken && !binding.initializer && staticBinding(binding.name),
      ))
  );
}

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
  function constantInitializer(expression) {
    if (!expression || !ts.isIdentifier(expression)) return undefined;
    const declaration = checker.getSymbolAtLocation(expression)?.declarations?.[0];
    if (
      declaration &&
      ts.isVariableDeclaration(declaration) &&
      declaration.parent.flags & ts.NodeFlags.Const
    )
      return declaration.initializer;
    return undefined;
  }

  function memberName(expression) {
    const value = constantInitializer(expression) ?? expression;
    return value && ts.isStringLiteralLike(value) ? value.text : undefined;
  }

  function safeGlobalKey(expression) {
    const member = memberName(expression);
    if (member !== undefined) return !jestNames.has(member);
    const value = constantInitializer(expression);
    if (!value || !ts.isCallExpression(value) || !ts.isPropertyAccessExpression(value.expression))
      return false;
    const { expression: owner, name } = value.expression;
    return (
      ts.isIdentifier(owner) &&
      owner.text === 'Symbol' &&
      name.text === 'for' &&
      !checker.getSymbolAtLocation(owner)?.declarations?.length
    );
  }

  function resolve(expression, members = [], seen = new Set(), calls = 0) {
    if (wraps(expression)) return resolve(expression.expression, members, seen, calls);
    if (ts.isCallExpression(expression))
      return resolve(expression.expression, members, seen, calls + 1);
    if (ts.isTaggedTemplateExpression(expression))
      return resolve(expression.tag, members, seen, calls + 1);
    if (ts.isPropertyAccessExpression(expression))
      return resolve(expression.expression, [expression.name.text, ...members], seen, calls);
    if (ts.isElementAccessExpression(expression)) {
      const member = memberName(expression.argumentExpression);
      return resolve(expression.expression, [member, ...members], seen, calls);
    }
    if (!ts.isIdentifier(expression)) return null;

    const symbol = ts.isShorthandPropertyAssignment(expression.parent)
      ? checker.getShorthandAssignmentValueSymbol(expression.parent)
      : checker.getSymbolAtLocation(expression);
    const declaration = symbol?.declarations?.[0];
    const global = !declaration && globalNamespaces.has(expression.text);
    if (global || namespaces.has(declaration))
      return {
        name: members[0],
        members: members.slice(1),
        namespace: true,
        global,
        unresolved: members.length > 0 && members[0] === undefined,
        calls,
      };
    if (!symbol) return { name: expression.text, members, calls };
    if (imports.has(declaration)) return { name: imports.get(declaration), members, calls };
    if (!declaration || seen.has(declaration)) return null;
    seen.add(declaration);

    if (ts.isVariableDeclaration(declaration) && declaration.initializer)
      return resolve(declaration.initializer, members, seen, calls);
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
        return resolve(owner.initializer, members, seen, calls);
    }
    return null;
  }

  function identify(expression) {
    const call = resolve(expression);
    if (!call) return null;
    const dynamic = call.unresolved || call.members.includes(undefined);
    if (dynamic && (call.namespace || jestNames.has(call.name)))
      throw new Error(`${source.fileName}: use a static Jest registration member`);
    if (!jestNames.has(call.name)) return null;
    if (call.members.some((member) => !jestMembers.has(member)))
      throw new Error(`${source.fileName}: unsupported Jest registration alias member`);
    return call;
  }

  function checkReference(node) {
    const parent = node.parent;
    if (
      !ts.isIdentifier(node) ||
      (!(ts.isShorthandPropertyAssignment(parent) && parent.name === node) &&
        !ts.isInExpressionContext(node)) ||
      (ts.isPropertyAccessExpression(parent) && parent.name === node)
    )
      return;

    const reference = resolve(node);
    if (!reference || !(reference.namespace || jestNames.has(reference.name))) return;

    let expression = node;
    while (
      expression.parent.expression === expression &&
      (wraps(expression.parent) ||
        ts.isPropertyAccessExpression(expression.parent) ||
        ts.isElementAccessExpression(expression.parent))
    )
      expression = expression.parent;

    const use = expression.parent;
    const call = identify(expression);
    if (!call && reference.global && resolve(expression)?.name !== undefined) return;
    if (
      !call &&
      reference.global &&
      ts.isCallExpression(use) &&
      ts.isPropertyAccessExpression(use.expression) &&
      [
        'jest.spyOn',
        'Object.getOwnPropertyDescriptor',
        'Object.defineProperty',
        'Reflect.deleteProperty',
      ].includes(`${use.expression.expression.getText(source)}.${use.expression.name.text}`) &&
      use.arguments[0] === expression &&
      safeGlobalKey(use.arguments[1])
    )
      return;

    if (
      call &&
      ((ts.isCallExpression(use) && use.expression === expression) ||
        (ts.isTaggedTemplateExpression(use) && use.tag === expression))
    )
      return;
    if (
      !reference.global &&
      ts.isVariableDeclaration(use) &&
      use.initializer === expression &&
      use.parent.flags & ts.NodeFlags.Const &&
      staticBinding(use.name)
    )
      return;
    throw new Error(
      `${source.fileName}: use a direct call or a const declaration for a Jest registration alias`,
    );
  }

  return { identify, checkReference, memberName };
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
  const { identify, checkReference, memberName } = jestCalls(source);
  let focused = false;

  function registration(node) {
    if (!ts.isCallExpression(node)) return null;
    const call = identify(node.expression);
    // Calling .each with its rows builds a registrar. Only calling that registrar registers a case.
    return call && (!call.members.includes('each') || call.calls > 0) ? call : null;
  }

  function lint(node, insideOpaqueCallback = false) {
    if (ts.isCallExpression(node) || ts.isExternalModuleReference(node)) {
      const module = ts.isCallExpression(node) ? node.arguments[0] : node.expression;
      if (
        memberName(module) === '@jest/globals' &&
        (ts.isExternalModuleReference(node) ||
          node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
      )
        throw new Error(`${file}: use an ES import for a Jest registration alias`);
    }
    checkReference(node);

    const call = registration(node);
    const suiteCallback = call && suiteNames.has(call.name) ? node.arguments[1] : undefined;
    if (
      call &&
      suiteNames.has(call.name) &&
      (!suiteCallback ||
        !(ts.isArrowFunction(suiteCallback) || ts.isFunctionExpression(suiteCallback)))
    )
      throw new Error(`${file}: use an inline Jest suite callback for traceability`);
    if (call && insideOpaqueCallback)
      throw new Error(
        `${file}: place registrations at file scope or inside an inline Jest suite callback`,
      );
    ts.forEachChild(node, (child) => {
      lint(child, insideOpaqueCallback || (ts.isFunctionLike(child) && child !== suiteCallback));
    });
  }

  function visit(node) {
    const call = registration(node);
    if (call) {
      const { name, members } = call;
      const [title, run] = node.arguments;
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
    ts.forEachChild(node, visit);
  }
  lint(source);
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
