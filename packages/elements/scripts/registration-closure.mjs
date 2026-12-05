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

const headingTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
// These expressions produce native tags through checked heading ranges or the
// chart's closed set of SVG builders. The review applies to one site per file.
/** @type {Record<string, Record<string, readonly string[]>>} */
const reviewedRenderTags = {
  'ki-chart/ki-chart.tsx': {
    Heading: headingTags.slice(1),
    tag: ['circle', 'g', 'line', 'path', 'polygon', 'rect', 'text'],
  },
  'ki-diagram/ki-diagram.tsx': { '`h${String(level)}`': headingTags },
  'ki-empty-state/ki-empty-state.tsx': { headingTag: headingTags },
  'ki-markdown/ki-markdown.tsx': {
    '`h${String(headingLevel(token.depth, this.headingOffset))}`': headingTags,
  },
  'ki-top-nav/ki-top-nav.tsx': { Heading: headingTags },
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
function literalTypes(expression, checker) {
  const type = checker.getTypeAtLocation(expression);
  return (type.isUnion() ? type.types : [type]).map((member) =>
    member.isLiteral() ? String(member.value) : undefined,
  );
}

function concatenate(left, right, separator = '') {
  return left.flatMap((prefix) =>
    right.map((suffix) =>
      prefix === undefined || suffix === undefined ? undefined : prefix + separator + suffix,
    ),
  );
}

function stringsAt(expression, checker, bindings = new Map(), visited = new Set()) {
  if (!expression || visited.has(expression)) return [undefined];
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
  if (
    ts.isBinaryExpression(expression) &&
    expression.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    return concatenate(read(expression.left), read(expression.right));
  }
  if (ts.isTemplateExpression(expression)) {
    return expression.templateSpans.reduce(
      (prefixes, span) =>
        concatenate(concatenate(prefixes, read(span.expression)), [span.literal.text]),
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
  if (!ts.isCallExpression(expression)) return literalTypes(expression, checker);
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
      (prefixes, part, index) => concatenate(prefixes, read(part), index ? separator : ''),
      [''],
    );
  }
  if (!ts.isIdentifier(callee)) return literalTypes(expression, checker);
  const helper = checker.getSymbolAtLocation(callee)?.valueDeclaration;
  if (!helper || !ts.isFunctionDeclaration(helper) || helper.body?.statements.length !== 1)
    return literalTypes(expression, checker);
  const [statement] = helper.body.statements;
  if (!ts.isReturnStatement(statement)) return literalTypes(expression, checker);
  const parameters = new Map(bindings);
  for (const [index, parameter] of helper.parameters.entries()) {
    parameters.set(checker.getSymbolAtLocation(parameter.name), read(args[index]));
  }
  return stringsAt(statement.expression, checker, parameters, seen);
}

function renderSite(node) {
  if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
    const tag = node.tagName;
    const literal = ts.isIdentifier(tag) && /^[a-z]/u.test(tag.text) ? tag.text : undefined;
    return { tag, literal };
  }
  if (!ts.isCallExpression(node)) return undefined;
  const callee = node.expression;
  if (
    (ts.isIdentifier(callee) && callee.text === 'h') ||
    (ts.isPropertyAccessExpression(callee) && callee.name.text === 'createElement')
  ) {
    return { tag: node.arguments[0] };
  }
  return undefined;
}

function renderTags({ tag, literal }, checker) {
  if (literal !== undefined) return [literal];
  if (tag) {
    const type = checker.getTypeAtLocation(tag);
    if (type.getCallSignatures().length || type.getConstructSignatures().length) return [];
  }
  return stringsAt(tag, checker);
}

/** Prepare the same source graph for checks with different reviewed edges. */
export function prepareRegistrationClosure(componentsRoot, tags) {
  const sourcesByTag = new Map(
    [...tags].map((tag) => {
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
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
    types: [],
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
  });
  const checker = program.getTypeChecker();
  return (graph, options) =>
    checkPreparedClosure(componentsRoot, sourcesByTag, program, checker, graph, options);
}

export function checkRegistrationClosure(componentsRoot, graph, options) {
  return prepareRegistrationClosure(componentsRoot, graph.keys())(graph, options);
}

function checkPreparedClosure(
  componentsRoot,
  sourcesByTag,
  program,
  checker,
  graph,
  { managed = parentManaged, reviews = reviewedRenderTags } = {},
) {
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
      const path = relative(componentsRoot, file);
      const reviewed = reviews[path] ?? {};
      const usedReviews = new Set();
      if (managed[tag]) {
        for (const child of managedRegistrations(source, checker)) registrations.add(child);
      }
      function visit(node) {
        const site = renderSite(node);
        if (site) {
          const candidates = renderTags(site, checker);
          const known = candidates.filter((child) => child !== undefined);
          if (candidates.includes(undefined)) {
            const expression = site.tag?.getText() ?? '<missing tag>';
            const choices = Object.hasOwn(reviewed, expression) ? reviewed[expression] : undefined;
            if (
              !choices?.length ||
              usedReviews.has(expression) ||
              known.some((tag) => !choices.includes(tag))
            ) {
              const { line } = source.getLineAndCharacterOfPosition(node.getStart());
              violations.add(
                `${path}:${line + 1} unresolved render tag ${expression} has no complete site review`,
              );
            } else {
              usedReviews.add(expression);
              known.push(...choices);
            }
          }
          for (const child of known) {
            observed.add(child);
            if (child.startsWith('ki-') && !closure.has(child)) {
              violations.add(`${path} renders ${child} outside the closure of ${tag}`);
            }
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
      for (const expression of Object.keys(reviewed)) {
        if (!usedReviews.has(expression)) {
          violations.add(`${path} has an unused render tag review for ${expression}`);
        }
      }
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
