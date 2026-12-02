import { globSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import ts from 'typescript';

import { managedRegistrations } from './parent-registration.mjs';

// Executable children that deliberately stay outside Stencil's dependency graph.
const internalDependencies = {
  'ki-chip-group': ['ki-tooltip'],
  'ki-dialog': ['ki-button'],
  'ki-markdown': ['ki-code-block', 'ki-divider', 'ki-link', 'ki-note'],
  'ki-segment': ['ki-tooltip'],
  'ki-sidebar-item': ['ki-tooltip'],
  'ki-table': ['ki-checkbox'],
  'ki-toaster': ['ki-button', 'ki-toast'],
};

// These parents import and define their own children on demand. Eager imports
// would also register the glyphs bundled with features the host has not used.
/** @type {Record<string, readonly string[]>} */
const parentManaged = {
  'ki-data-table': [
    'ki-avatar',
    'ki-badge',
    'ki-format-date',
    'ki-format-number',
    'ki-menu',
    'ki-menu-item',
  ],
  'ki-filter-bar': [
    'ki-button',
    'ki-chip',
    'ki-chip-group',
    'ki-menu',
    'ki-menu-item',
    'ki-option',
    'ki-segment',
    'ki-segmented-control',
    'ki-select',
  ],
};

export function registrationGraph(components) {
  const graph = new Map(
    components.map(({ tag, dependencies }) => [
      tag,
      [...new Set([...dependencies, ...(internalDependencies[tag] ?? [])])]
        .filter((child) => !parentManaged[tag]?.includes(child))
        .sort(),
    ]),
  );
  for (const [tag, children] of graph) {
    for (const child of children) {
      if (!graph.has(child) || child === tag) {
        throw new Error(`Invalid Elements registration edge ${tag} → ${child}`);
      }
    }
  }
  return graph;
}

// Follow declarations through the compiler's lexical bindings. Collect strings
// only when we can resolve the expression without evaluating component code.
function stringsAt(expression, checker, bindings = new Map(), visited = new Set()) {
  if (!expression || visited.has(expression)) return [];
  if (ts.isStringLiteralLike(expression)) return [expression.text];
  const seen = new Set(visited).add(expression);
  const read = (node) => stringsAt(node, checker, bindings, seen);
  if (
    ts.isAsExpression(expression) ||
    ts.isParenthesizedExpression(expression) ||
    ts.isSatisfiesExpression(expression)
  ) {
    return read(expression.expression);
  }
  if (ts.isConditionalExpression(expression)) {
    return [...read(expression.whenTrue), ...read(expression.whenFalse)];
  }
  if (ts.isTemplateExpression(expression)) {
    return expression.templateSpans.reduce(
      (prefixes, span) =>
        prefixes.flatMap((prefix) =>
          read(span.expression).map((suffix) => prefix + suffix + span.literal.text),
        ),
      [expression.head.text],
    );
  }
  if (ts.isIdentifier(expression)) {
    const symbol = checker.getSymbolAtLocation(expression);
    if (bindings.has(symbol)) return bindings.get(symbol);
    const declaration = symbol?.valueDeclaration;
    if (
      declaration &&
      ts.isVariableDeclaration(declaration) &&
      (declaration.parent.flags & ts.NodeFlags.Const) !== 0
    ) {
      return read(declaration.initializer);
    }
  }
  if (!ts.isCallExpression(expression)) return [];
  const { expression: callee, arguments: args } = expression;
  if (
    ts.isPropertyAccessExpression(callee) &&
    callee.name.text === 'join' &&
    ts.isArrayLiteralExpression(callee.expression) &&
    args[0] &&
    ts.isStringLiteral(args[0])
  ) {
    const separator = args[0].text;
    return callee.expression.elements.reduce(
      (prefixes, part, index) =>
        prefixes.flatMap((prefix) =>
          read(part).map((suffix) => (index ? prefix + separator + suffix : suffix)),
        ),
      [''],
    );
  }
  if (!ts.isIdentifier(callee)) return [];
  const helper = checker.getSymbolAtLocation(callee)?.valueDeclaration;
  if (!helper || !ts.isFunctionDeclaration(helper) || helper.body?.statements.length !== 1)
    return [];
  const [statement] = helper.body.statements;
  if (!ts.isReturnStatement(statement)) return [];
  const parameters = new Map(bindings);
  for (const [index, parameter] of helper.parameters.entries()) {
    parameters.set(checker.getSymbolAtLocation(parameter.name), read(args[index]));
  }
  return stringsAt(statement.expression, checker, parameters, seen);
}

function renderTags(node, checker) {
  if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
    const name = node.tagName;
    return ts.isIdentifier(name) && name.text.startsWith('ki-')
      ? [name.text]
      : stringsAt(name, checker);
  }
  if (!ts.isCallExpression(node)) return [];
  const callee = node.expression;
  if (
    (ts.isIdentifier(callee) && callee.text === 'h') ||
    (ts.isPropertyAccessExpression(callee) && callee.name.text === 'createElement')
  ) {
    return stringsAt(node.arguments[0], checker);
  }
  return [];
}

export function checkRegistrationClosure(componentsRoot, graph, managed = parentManaged) {
  const sourcesByTag = new Map(
    [...graph.keys()].map((tag) => {
      const cwd = resolve(componentsRoot, tag);
      return [
        tag,
        globSync(['**/*.ts', '**/*.tsx'], {
          cwd,
          exclude: ['**/*.spec.*', '**/*.e2e.*', '**/*.stories.*', '**/*.d.ts', '**/gallery.ts'],
        }).map((file) => join(cwd, file)),
      ];
    }),
  );
  const program = ts.createProgram([...sourcesByTag.values()].flat(), {
    jsx: ts.JsxEmit.Preserve,
    noLib: true,
    noResolve: true,
  });
  const checker = program.getTypeChecker();
  const violations = new Set();
  for (const [tag, files] of sourcesByTag) {
    const closure = new Set([tag]);
    const observed = new Set();
    const registrations = new Set();
    for (const parent of closure) {
      for (const child of graph.get(parent)) closure.add(child);
    }
    for (const child of managed[tag] ?? []) {
      if (!graph.has(child) || child === tag) {
        violations.add(`Invalid parent-managed Elements registration edge ${tag} → ${child}`);
      }
      closure.add(child);
    }
    for (const file of files) {
      const source = program.getSourceFile(file);
      if (managed[tag]) {
        for (const child of managedRegistrations(source, checker)) registrations.add(child);
      }
      function visit(node) {
        for (const child of renderTags(node, checker)) {
          observed.add(child);
          if (child.startsWith('ki-') && !closure.has(child)) {
            violations.add(
              `${relative(componentsRoot, file)} renders ${child} outside the closure of ${tag}`,
            );
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
    for (const child of internalDependencies[tag] ?? []) {
      if (!observed.has(child)) violations.add(`${tag} declares ${child} without a render site`);
    }
    for (const child of managed[tag] ?? []) {
      if (!registrations.has(child)) {
        violations.add(`${tag} declares parent-managed ${child} without a lifecycle registration`);
      }
    }
  }
  if (violations.size) throw new Error([...violations].sort().join('\n'));
}
