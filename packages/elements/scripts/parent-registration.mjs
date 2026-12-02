import ts from 'typescript';

// Find an import whose resolved module is passed to the actual define callback.
// A bare import does not register a custom element in the direct entries.
function importedTag(call) {
  if (!call || !ts.isCallExpression(call) || call.expression.kind !== ts.SyntaxKind.ImportKeyword) {
    return undefined;
  }
  const [specifier] = call.arguments;
  if (!specifier || !ts.isStringLiteral(specifier)) return undefined;
  return (
    /^kimen-optional:(ki-[a-z0-9-]+)$/u.exec(specifier.text)?.[1] ??
    /^\.\.\/(ki-[a-z0-9-]+)\/\1(?:\.js)?$/u.exec(specifier.text)?.[1]
  );
}

function find(node, predicate) {
  return node && (predicate(node) || ts.forEachChild(node, (child) => find(child, predicate)));
}

function callable(expression, checker) {
  if (!expression) return undefined;
  if (ts.isArrowFunction(expression) || ts.isFunctionExpression(expression)) return expression;
  const declaration = checker.getSymbolAtLocation(expression)?.valueDeclaration;
  return declaration && ts.isFunctionDeclaration(declaration) ? declaration : undefined;
}

function registersModule(callback, checker) {
  const fn = callable(callback, checker);
  const parameter = fn?.parameters[0];
  if (!parameter) return false;
  const fromModule = (node) => {
    const value = ts.isAsExpression(node) ? node.expression : node;
    return checker.getSymbolAtLocation(value)?.valueDeclaration === parameter;
  };
  return find(fn.body, (node) => {
    if (!ts.isCallExpression(node)) return false;
    const call = node.expression;
    if (ts.isPropertyAccessExpression(call)) {
      return call.name.text === 'defineCustomElement' && fromModule(call.expression);
    }
    const binding = checker.getSymbolAtLocation(call)?.valueDeclaration;
    if (!binding || !ts.isBindingElement(binding) || !ts.isObjectBindingPattern(binding.parent)) {
      return false;
    }
    const { parent } = binding.parent;
    return (
      (binding.propertyName ?? binding.name).getText() === 'defineCustomElement' &&
      (parent === parameter ||
        (ts.isVariableDeclaration(parent) && parent.initializer && fromModule(parent.initializer)))
    );
  });
}

function thenSource(call, checker) {
  const callee = call.expression;
  if (
    ts.isPropertyAccessExpression(callee) &&
    callee.name.text === 'then' &&
    registersModule(call.arguments[0], checker)
  ) {
    return callee.expression;
  }
}

function registeredTag(call, checker) {
  const direct = importedTag(thenSource(call, checker));
  if (direct) return direct;

  // An on-demand helper can receive a callback that imports the child. Check
  // that this exact parameter feeds a .then() that calls defineCustomElement.
  const helper = callable(call.expression, checker);
  if (!helper?.body) return undefined;
  for (const [index, argument] of call.arguments.entries()) {
    if (!ts.isArrowFunction(argument)) continue;
    const tag = importedTag(argument.body);
    const loader = helper.parameters[index];
    if (
      tag &&
      loader &&
      find(helper.body, (node) => {
        if (!ts.isCallExpression(node)) return false;
        const source = thenSource(node, checker);
        return (
          source &&
          ts.isCallExpression(source) &&
          checker.getSymbolAtLocation(source.expression)?.valueDeclaration === loader
        );
      })
    )
      return tag;
  }
}

export function managedRegistrations(source, checker) {
  const tags = new Set();
  const visited = new Set();
  function visit(node) {
    if (visited.has(node)) return;
    visited.add(node);
    if (ts.isCallExpression(node)) {
      const tag = registeredTag(node, checker);
      if (tag) tags.add(tag);
      const callee = node.expression;
      if (
        ts.isPropertyAccessExpression(callee) &&
        callee.expression.kind === ts.SyntaxKind.ThisKeyword
      ) {
        const method = checker.getSymbolAtLocation(callee.name)?.valueDeclaration;
        if (method && ts.isMethodDeclaration(method) && method.body) visit(method.body);
      }
    }
    ts.forEachChild(node, visit);
  }
  for (const type of source.statements.filter(ts.isClassDeclaration)) {
    for (const method of type.members.filter(ts.isMethodDeclaration)) {
      if (
        method.body &&
        /^(?:connectedCallback|component(?:Will|Did)\w+|render)$/u.test(method.name.getText())
      ) {
        visit(method.body);
      }
    }
  }
  return tags;
}
