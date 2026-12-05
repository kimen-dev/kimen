import ts from 'typescript';

const suites = new Set(['describe', 'xdescribe', 'fdescribe']);
const cases = new Set(['test', 'it', 'xtest', 'xit', 'fit']);
const modifiers = new Set(['only', 'skip', 'todo', 'each', 'concurrent', 'failing']);
const excludedRegistrars = new Set(['xdescribe', 'xtest', 'xit', 'fdescribe', 'fit']);
const excludedModes = new Set(['only', 'skip', 'todo', 'failing']);
const realms = new Set(['global', 'globalThis']);
const jestLoaders = new Set(['requireActual', 'requireMock']);
const jestModule = '@jest/globals';
const isRegistrar = (name) => suites.has(name) || cases.has(name);
const isInline = (node) => node && (ts.isArrowFunction(node) || ts.isFunctionExpression(node));

function isReference(node) {
  if (!ts.isIdentifier(node)) return false;
  const { parent } = node;
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return false;
  return ts.isShorthandPropertyAssignment(parent) || ts.isInExpressionContext(node);
}

export function checkDirectJestRegistration(text, fileName) {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const options = { noLib: true, noResolve: true, types: [] };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = (file) => (file === fileName ? source : undefined);
  const checker = ts.createProgram([fileName], options, host).getTypeChecker();
  const imported = new Set();
  const jestUtilities = new Set();

  function fail(node, message) {
    const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source));
    const error = new Error(`${fileName}:${line + 1}:${character + 1}: ${message}`);
    error.location = { line: line + 1, column: character };
    throw error;
  }

  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || statement.moduleSpecifier.text !== jestModule)
      continue;
    const clause = statement.importClause;
    const bindings = clause?.namedBindings;
    if (clause?.name || (bindings && ts.isNamespaceImport(bindings)))
      fail(statement, 'Import Jest registration APIs by name from the literal @jest/globals.');
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const item of bindings.elements) {
      const name = item.propertyName?.text ?? item.name.text;
      if (name === 'jest') jestUtilities.add(item);
      if (!isRegistrar(name)) continue;
      if (item.name.text !== name)
        fail(item, 'Use the original name of each Jest registration API.');
      imported.add(item);
    }
  }

  function declaration(node) {
    const symbol = ts.isShorthandPropertyAssignment(node.parent)
      ? checker.getShorthandAssignmentValueSymbol(node.parent)
      : checker.getSymbolAtLocation(node);
    return symbol?.declarations?.[0];
  }

  function registrar(node) {
    if (!ts.isIdentifier(node) || !isRegistrar(node.text)) return false;
    const binding = declaration(node);
    return !binding || imported.has(binding);
  }

  function direct(node) {
    const members = [];
    while (ts.isPropertyAccessExpression(node) && !node.questionDotToken) {
      members.unshift(node.name.text);
      node = node.expression;
    }
    if (!registrar(node) || members.some((name) => !modifiers.has(name))) return;
    if (members.includes('each') && members.at(-1) !== 'each') return;
    return { name: node.text, members };
  }

  function invocation(node) {
    if (!ts.isCallExpression(node) || node.questionDotToken) return;
    const head = node.expression;
    const call = direct(head);
    if (call) return call.members.includes('each') ? undefined : call;
    const built = ts.isCallExpression(head)
      ? head.expression
      : ts.isTaggedTemplateExpression(head)
        ? head.tag
        : undefined;
    const each = built && direct(built);
    return each?.members.includes('each') ? each : undefined;
  }

  function initializer(node) {
    const binding = declaration(node);
    if (binding && ts.isVariableDeclaration(binding) && binding.parent.flags & ts.NodeFlags.Const)
      return binding.initializer;
  }

  function yogaCondition(node) {
    const probe =
      ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken
        ? node.operand
        : node;
    return (
      ts.isIdentifier(probe) &&
      initializer(probe)?.getText(source) === 'process.env.KIMEN_NOTE_YOGA'
    );
  }

  function checkRegistrationContext(node) {
    for (let parent = node.parent; !ts.isSourceFile(parent); parent = parent.parent) {
      if (ts.isBlock(parent) || ts.isExpressionStatement(parent)) continue;
      if (ts.isIfStatement(parent) && yogaCondition(parent.expression)) continue;
      const enclosing = isInline(parent) && invocation(parent.parent);
      if (enclosing && suites.has(enclosing.name) && parent.parent.arguments[1] === parent) {
        parent = parent.parent;
        continue;
      }
      fail(
        node,
        'Register Jest cases at file scope or inside an inline suite callback. Registration cannot run conditionally.',
      );
    }
  }

  function checkGlobal(node) {
    const parent = node.parent;
    if (
      ts.isPropertyAccessExpression(parent) &&
      parent.expression === node &&
      !isRegistrar(parent.name.text) &&
      !realms.has(parent.name.text) &&
      parent.name.text !== 'require'
    )
      return;

    // Existing native fixtures replace individual built-ins or symbol registries.
    if (
      ts.isCallExpression(parent) &&
      parent.arguments[0] === node &&
      ts.isPropertyAccessExpression(parent.expression)
    ) {
      const { expression, name } = parent.expression;
      const method = `${expression.getText(source)}.${name.text}`;
      const key = parent.arguments[1];
      if (
        [
          'jest.spyOn',
          'Object.getOwnPropertyDescriptor',
          'Object.defineProperty',
          'Reflect.deleteProperty',
        ].includes(method) &&
        key
      ) {
        if (
          ts.isStringLiteralLike(key) &&
          !isRegistrar(key.text) &&
          !realms.has(key.text) &&
          key.text !== 'require'
        )
          return;
        const value = ts.isIdentifier(key) && initializer(key);
        if (
          value &&
          ts.isCallExpression(value) &&
          value.expression.getText(source) === 'Symbol.for'
        )
          return;
      }
    }
    fail(node, 'Use Jest test globals directly without aliasing or accessing the global object.');
  }

  function literalLoader(reference) {
    const use = reference.parent;
    const mod = ts.isCallExpression(use) && use.expression === reference && use.arguments[0];
    if (!mod || !ts.isStringLiteralLike(mod) || mod.text === jestModule)
      fail(
        reference,
        'Call require directly with a literal module specifier. Import @jest/globals by name.',
      );
  }

  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const module = node.arguments[0];
      if (!module || !ts.isStringLiteralLike(module) || module.text === jestModule)
        fail(node, 'Use a literal module specifier and named ES imports for @jest/globals.');
    }
    if (ts.isExternalModuleReference(node) && node.expression?.text === jestModule)
      fail(node, 'Use named ES imports for @jest/globals.');
    if (isReference(node)) {
      const parent = node.parent;
      const binding = declaration(node);
      if (!binding && node.text === 'require') {
        const resolver =
          ts.isPropertyAccessExpression(parent) &&
          parent.expression === node &&
          parent.name.text === 'resolve';
        literalLoader(resolver ? parent : node);
      }
      if (!binding && node.text === 'module')
        fail(node, 'Load CommonJS fixtures directly with a literal require.');
      if (jestUtilities.has(binding) || (!binding && node.text === 'jest')) {
        if (!ts.isPropertyAccessExpression(parent) || parent.expression !== node)
          fail(node, 'Access Jest utilities through their named members.');
        if (jestLoaders.has(parent.name.text)) literalLoader(parent);
      }
      if (realms.has(node.text) && !declaration(node)) checkGlobal(node);
      if (registrar(node)) {
        let target = node;
        while (ts.isPropertyAccessExpression(target.parent) && target.parent.expression === target)
          target = target.parent;
        const call = direct(target);
        const use = target.parent;
        const tagged = ts.isTaggedTemplateExpression(use) && use.tag === target;
        if (
          !call ||
          !(
            (ts.isCallExpression(use) && use.expression === target && !use.questionDotToken) ||
            (tagged && call.members.includes('each'))
          )
        )
          fail(
            node,
            'Call Jest registration APIs directly. Aliases and computed members are forbidden.',
          );
        if (
          excludedRegistrars.has(call.name) ||
          call.members.some((name) => excludedModes.has(name))
        )
          fail(
            node,
            'Native Jest evidence requires ordinary test registrations. Focused, skipped, pending and expected-failure modes are forbidden.',
          );
        if (
          call.members.includes('each') &&
          !(
            ts.isExpressionStatement(use.parent) ||
            (ts.isCallExpression(use.parent) &&
              use.parent.expression === use &&
              !use.parent.questionDotToken)
          )
        )
          fail(use, 'Call the Jest each builder directly without storing or passing it.');
      }
    }

    const call = invocation(node);
    if (call) {
      if (
        suites.has(call.name) &&
        (!isInline(node.arguments[1]) ||
          node.arguments[1].modifiers?.some(
            (modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword,
          ))
      )
        fail(node, 'Use a synchronous inline Jest suite callback.');
      checkRegistrationContext(node);
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
}

export const directRegistrationRule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { direct: '{{message}}' },
  },
  create(context) {
    return {
      Program(node) {
        try {
          checkDirectJestRegistration(context.sourceCode.text, context.filename);
        } catch (error) {
          if (!error.location) throw error;
          context.report({
            node,
            loc: error.location,
            messageId: 'direct',
            data: { message: error.message },
          });
        }
      },
    };
  },
};
