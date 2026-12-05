import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, resolve, sep } from 'node:path';
import ts from 'typescript';

const typesDirectory = fileURLToPath(new URL('../../elements/dist/types/', import.meta.url));
const builtins = new Set([
  'ReactNode',
  'AbortSignal',
  'Blob',
  'Array',
  'ReadonlyArray',
  'Readonly',
  'Record',
  'Partial',
  'Required',
  'Pick',
  'Omit',
  'Exclude',
  'Extract',
  'NonNullable',
  'Date',
  'Map',
  'ReadonlyMap',
  'Set',
  'ReadonlySet',
  'Promise',
  'RegExp',
  'Error',
  'Iterable',
  'Iterator',
  'ReturnType',
  'Parameters',
]);
const parse = (file, text) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);

export function restoreLibraryReferences(type, authored = '') {
  for (const [, qualified, name] of authored.matchAll(/\b(Intl\.([\w]+))\b/gu)) {
    type = type.replaceAll(new RegExp(`(?<![.\\w])${name}\\b`, 'gu'), qualified);
  }
  return type;
}

function references(node, imports) {
  const names = new Set();
  function visit(child, parameters) {
    if (ts.isImportTypeNode(child))
      throw new Error('Review inline declaration imports before using them on native');
    const scope = child.typeParameters
      ? new Set([...parameters, ...child.typeParameters.map(({ name }) => name.text)])
      : parameters;
    const target = ts.isTypeReferenceNode(child)
      ? child.typeName
      : ts.isTypeQueryNode(child)
        ? child.exprName
        : ts.isExpressionWithTypeArguments(child)
          ? child.expression
          : undefined;
    if (target) {
      const name = target.getText();
      if (
        !builtins.has(name) &&
        !imports.has(name) &&
        !scope.has(name) &&
        !/^Intl\.\w+$/u.test(name)
      )
        names.add(name);
    }
    ts.forEachChild(child, (item) => visit(item, scope));
  }
  visit(node, new Set());
  return names;
}

function inside(path, root) {
  const suffix = relative(root, path);
  return suffix && suffix !== '..' && !suffix.startsWith('..' + sep);
}

function declarationContext(source) {
  const symbols = new Map();
  for (const node of source.statements) {
    if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) {
      symbols.set(node.name.text, { declaration: node });
    } else if (ts.isVariableStatement(node) && node.declarationList.flags & ts.NodeFlags.Const) {
      for (const binding of node.declarationList.declarations) {
        if (ts.isIdentifier(binding.name) && binding.type && !binding.initializer) {
          symbols.set(binding.name.text, { declaration: binding });
        }
      }
    } else if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const list = ts.isImportDeclaration(node)
        ? node.importClause?.namedBindings
        : node.exportClause;
      if (!list || !(ts.isNamedImports(list) || ts.isNamedExports(list))) continue;
      for (const binding of list.elements) {
        const name = binding.propertyName?.text ?? binding.name.text;
        symbols.set(binding.name.text, { name, module: node.moduleSpecifier?.text });
      }
    }
  }
  return symbols;
}

export function portableTypes(tag, syntax, declaration, imports) {
  const pending = references(parse('props.ts', syntax), imports);
  if (!pending.size) return '';
  if (!declaration || !/^(?:[a-z0-9-]+\/)*[a-z0-9-]+(?:\.[a-z0-9-]+)*\.d\.ts$/u.test(declaration)) {
    throw new Error(`${tag}: use a reviewed portable declaration for ${[...pending].join(', ')}`);
  }

  const root = realpathSync(typesDirectory);
  const scopes = new Map();
  function scope(path) {
    const file = realpathSync(path);
    if (!inside(file, root)) throw new Error(`${tag}: declaration escaped the elements types tree`);
    if (!scopes.has(file)) {
      scopes.set(file, declarationContext(parse(file, readFileSync(file, 'utf8'))));
    }
    return { file, symbols: scopes.get(file) };
  }

  function lookup(context, name, seen = new Set()) {
    const marker = `${context.file}:${name}`;
    if (seen.has(marker)) throw new Error(`${tag}: cyclic declaration alias for ${name}`);
    seen.add(marker);
    const binding = context.symbols.get(name);
    if (!binding) throw new Error(`${tag}: portable declaration lacks ${name}`);
    if (binding.declaration) return { context, node: binding.declaration };
    if (!binding.module) return lookup(context, binding.name, seen);
    if (!/^\.{1,2}\/.+\.js$/u.test(binding.module)) {
      throw new Error(
        `${tag}: review non-portable declaration import ${binding.module} for ${name}`,
      );
    }
    const sibling = resolve(dirname(context.file), binding.module.replaceAll(/\.js$/gu, '.d.ts'));
    if (!inside(sibling, root))
      throw new Error(`${tag}: declaration escaped the elements types tree`);
    return lookup(scope(sibling), binding.name, seen);
  }

  const chosen = new Map();
  function add(name, context) {
    const resolved = lookup(context, name);
    const { node } = resolved;
    const previous = chosen.get(name);
    if (previous?.node === node) return;
    if (previous) throw new Error(`${tag}: portable declaration collision for ${name}`);
    const source = node.getSourceFile();
    const offset = node.getStart(source);
    let text = node.getText();
    const substitutions = [];
    function collect(child) {
      // Inline a declared tuple for a type query. Public native signatures can
      // retain the exact union without exposing a web runtime constant.
      if (ts.isTypeQueryNode(child) && ts.isIdentifier(child.exprName)) {
        const { node: binding } = lookup(resolved.context, child.exprName.text);
        const type = ts.isVariableDeclaration(binding) && binding.type;
        if (
          type &&
          ts.isTypeOperatorNode(type) &&
          type.operator === ts.SyntaxKind.ReadonlyKeyword &&
          ts.isTupleTypeNode(type.type) &&
          type.type.elements.every(ts.isLiteralTypeNode)
        ) {
          substitutions.push({
            start: child.getStart(source) - offset,
            end: child.getEnd() - offset,
            type: `(${type.getText()})`,
          });
        }
      }
      ts.forEachChild(child, collect);
    }
    collect(node);
    for (const substitution of substitutions.reverse()) {
      text = text.slice(0, substitution.start) + substitution.type + text.slice(substitution.end);
    }
    const start = node.name.getStart(source) - offset;
    const renamed = text.slice(0, start) + name + text.slice(start + node.name.getWidth(source));
    const statement = ts.isVariableDeclaration(node)
      ? `declare const ${renamed};`
      : renamed.startsWith('export ')
        ? renamed
        : `export ${renamed}`;
    chosen.set(name, { node, statement });
    for (const dependency of references(parse('portable.ts', statement), imports))
      add(dependency, resolved.context);
  }

  const entry = scope(join(root, declaration));
  for (const name of pending) {
    if (entry.symbols.has(name)) add(name, entry);
  }
  // Stencil can inline a declaration and keep a private binding from the
  // sibling that defined it. Search only the scopes the named imports reached.
  for (const name of pending) {
    if (chosen.has(name)) continue;
    const matches = [...scopes].filter(([, symbols]) => symbols.has(name));
    if (matches.length !== 1) {
      throw new Error(
        `${tag}: portable declaration ${matches.length ? 'ambiguously defines' : 'lacks'} ${name}`,
      );
    }
    const [[file, symbols]] = matches;
    add(name, { file, symbols });
  }
  return [...chosen.values()].map(({ statement }) => statement).join('\n\n') + '\n\n';
}
