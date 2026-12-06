// The public surface of the generative packages: every exported name with its
// kinds and printed signature, read from the package's built declarations.
// scripts/gates/check-package-api.mjs compares it with the committed snapshot.
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

import ts from 'typescript';

import { canonicalJson, sha256 } from './canonical-json.mjs';
import { buildPublicModuleSurface } from './public-api-snapshot.mjs';

// A data export is declared with the data itself as its type: the generated
// catalog. That content moves with every component and is owned by its
// generator, so the snapshot records that the export exists, not what it
// holds. `SURFACE_DOCUMENT` is declared `string`, so the snapshot records its
// signature, and a return to a literal type fails this gate.
export const GENERATIVE_PACKAGES = Object.freeze([
  Object.freeze({
    name: '@kimen/react-native',
    directory: 'packages/react-native',
    snapshot: 'changes/api/packages/react-native.json',
    dataExports: Object.freeze({}),
  }),
  Object.freeze({
    name: '@kimen/animation',
    directory: 'packages/animation',
    snapshot: 'changes/api/packages/animation.json',
    dataExports: Object.freeze({}),
  }),
  Object.freeze({
    name: '@kimen/catalog',
    directory: 'packages/catalog',
    snapshot: 'changes/api/packages/catalog.json',
    dataExports: Object.freeze({
      catalogData: 'the catalog generated from the elements manifest, sealed by catalog-sync',
    }),
  }),
  Object.freeze({
    name: '@kimen/emitter',
    directory: 'packages/emitter',
    snapshot: 'changes/api/packages/emitter.json',
    dataExports: Object.freeze({}),
  }),
  Object.freeze({
    name: '@kimen/mcp-server',
    directory: 'packages/mcp-server',
    snapshot: 'changes/api/packages/mcp-server.json',
    dataExports: Object.freeze({}),
  }),
  Object.freeze({
    name: '@kimen/adapter-a2ui',
    directory: 'packages/adapter-a2ui',
    snapshot: 'changes/api/packages/adapter-a2ui.json',
    dataExports: Object.freeze({}),
  }),
  Object.freeze({
    name: '@kimen/adapter-mcp-apps',
    directory: 'packages/adapter-mcp-apps',
    snapshot: 'changes/api/packages/adapter-mcp-apps.json',
    dataExports: Object.freeze({}),
  }),
]);

const compilerOptions = Object.freeze({
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ESNext,
  skipLibCheck: true,
  noEmit: true,
});

const resolveAlias = (checker, symbol) =>
  (symbol.flags & ts.SymbolFlags.Alias) !== 0 ? checker.getAliasedSymbol(symbol) : symbol;

const referencedName = (node) => {
  if (ts.isTypeReferenceNode(node)) return node.typeName;
  if (ts.isExpressionWithTypeArguments(node)) return node.expression;
  if (ts.isTypeQueryNode(node)) return node.exprName;
  if (ts.isImportTypeNode(node)) return node.qualifier;
  return undefined;
};

// A printed signature names the types it uses, not their members. So every
// package-local type a public signature reaches must be exported too, or a
// change inside it would never reach the snapshot.
function unexportedLocalTypes(packageRoot, declarationFiles) {
  const program = ts.createProgram({ rootNames: declarationFiles, options: compilerOptions });
  const checker = program.getTypeChecker();
  const exported = new Set(
    declarationFiles.flatMap((fileName) => {
      const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(fileName));
      return checker
        .getExportsOfModule(moduleSymbol)
        .map((symbol) => resolveAlias(checker, symbol));
    }),
  );
  const packagePath = (declaration) => relative(packageRoot, declaration.getSourceFile().fileName);
  const isLocal = (declaration) => {
    const path = packagePath(declaration);
    return !path.startsWith('..') && !isAbsolute(path) && !path.split(sep).includes('node_modules');
  };

  const unexported = new Set();
  const visited = new Set();
  const pending = [...exported];
  while (pending.length > 0) {
    const symbol = pending.pop();
    if (visited.has(symbol)) continue;
    visited.add(symbol);
    const visit = (node) => {
      const name = referencedName(node);
      const target = name === undefined ? undefined : checker.getSymbolAtLocation(name);
      if (target !== undefined) {
        const referenced = resolveAlias(checker, target);
        const localDeclaration = referenced.declarations?.find(isLocal);
        if (
          localDeclaration !== undefined &&
          (referenced.flags & ts.SymbolFlags.TypeParameter) === 0
        ) {
          if (!exported.has(referenced)) {
            unexported.add(`${referenced.name} (${packagePath(localDeclaration)})`);
          }
          pending.push(referenced);
        }
      }
      ts.forEachChild(node, visit);
    };
    for (const declaration of symbol.declarations?.filter(isLocal) ?? []) visit(declaration);
  }
  return [...unexported].sort();
}

/** The snapshot of one package, from its package.json and built declarations. */
export function buildPackageApiSnapshot({ name, packageRoot, packageJson, dataExports = {} }) {
  const root = realpathSync(resolve(packageRoot));
  const animationModules =
    name === '@kimen/animation'
      ? JSON.parse(readFileSync(resolve(root, packageJson.customElements), 'utf8')).modules
      : null;
  const componentSubpaths =
    animationModules?.map(({ path }) => ({
      publicSubpath: `./${path.slice('dist/components/'.length, -'.js'.length)}`,
      import: `./${path}`,
      types: `./${path.slice(0, -'.js'.length)}.d.ts`,
    })) ?? null;
  const modules = buildPublicModuleSurface({
    packageName: name,
    packageJson,
    declarationSources: { packageRoot: root },
    componentSubpaths,
  });

  const declarationFiles = Object.values(modules)
    .map(({ declaration }) => declaration)
    .filter((declaration) => declaration !== null)
    .map((declaration) => resolve(root, declaration));
  // Stencil's generated component interfaces are accounted for by Animation's CEM facet.
  const componentInterfaces = new Set(
    animationModules?.flatMap(({ declarations }) =>
      declarations
        .filter(({ customElement }) => customElement)
        .map(({ name }) => `${name} (dist/types/components.d.ts)`),
    ),
  );
  const unexported = unexportedLocalTypes(root, declarationFiles).filter(
    (entry) => !componentInterfaces.has(entry),
  );
  if (unexported.length > 0) {
    throw new Error(
      `${name}: public signatures reach ${unexported.join(', ')}, which the package does not export. Export each from the entry point, or keep it out of public signatures.`,
    );
  }

  for (const [symbolName, origin] of Object.entries(dataExports)) {
    const entries = Object.values(modules)
      .map(({ symbols }) => symbols[symbolName])
      .filter((entry) => entry?.kinds.includes('value'));
    if (entries.length === 0) {
      throw new Error(`${name}: data export ${symbolName} is not an exported value`);
    }
    for (const entry of entries) entry.signature = `generated data: ${origin}`;
  }
  return { package: name, modules };
}

/** Capture the named declarations and effective props behind their compact aliases. */
export function buildReactServerApi(declaration) {
  const program = ts.createProgram([declaration], { ...compilerOptions, strict: true });
  const checker = program.getTypeChecker();
  const file = program.getSourceFile(declaration);
  const module = file && checker.getSymbolAtLocation(file);
  if (!module) throw new Error(`Cannot read React server declarations at ${declaration}`);
  const flags = ts.TypeFormatFlags.NoTruncation;
  const packageTypes = dirname(file.fileName);
  const belongsToPackage = (symbol) =>
    symbol?.declarations?.some((part) => {
      const path = relative(packageTypes, part.getSourceFile().fileName);
      return !isAbsolute(path) && !path.split(sep).includes('..');
    });
  const active = new Set();
  function members(input) {
    return Object.fromEntries(
      checker.getPropertiesOfType(input).map((member) => [
        member.getName(),
        {
          optional: Boolean(member.flags & ts.SymbolFlags.Optional),
          type: describe(checker.getTypeOfSymbolAtLocation(member, file)),
        },
      ]),
    );
  }
  function describe(input) {
    const text = checker.typeToString(input, file, flags);
    if (active.has(input)) return text;
    active.add(input);
    try {
      if (input.isUnionOrIntersection()) {
        const constituents = input.types.map(describe);
        return constituents.every((part) => typeof part === 'string')
          ? text
          : { text, constituents };
      }
      if (belongsToPackage(input.getSymbol())) return { text, members: members(input) };
      if (input.objectFlags & ts.ObjectFlags.Reference) {
        const args = checker.getTypeArguments(input).map(describe);
        if (args.some((part) => typeof part !== 'string')) return { text, arguments: args };
      }
      return text;
    } finally {
      active.delete(input);
    }
  }
  return Object.fromEntries(
    checker.getExportsOfModule(module).map((exported) => {
      const symbol = resolveAlias(checker, exported);
      const type = checker.getTypeOfSymbolAtLocation(symbol, file);
      const signatures = type.getCallSignatures().map((signature) => {
        const props = signature.getParameters().map((parameter) => {
          const input = checker.getTypeOfSymbolAtLocation(parameter, file);
          return {
            index: checker
              .getIndexInfosOfType(input)
              .map(({ keyType, type }) => [
                checker.typeToString(keyType, file, flags),
                checker.typeToString(type, file, flags),
              ]),
            members: members(input),
          };
        });
        return {
          returns: checker.typeToString(checker.getReturnTypeOfSignature(signature), file, flags),
          effectiveProps: sha256(canonicalJson(props)),
        };
      });
      const declared = symbol.valueDeclaration?.type?.getText();
      return [
        exported.getName(),
        { type: declared ?? checker.typeToString(type, file, flags), signatures },
      ];
    }),
  );
}

/** What differs between two snapshots of the same package, one line per name. */
export function describeSnapshotChanges(before, after) {
  const changes = [];
  const subpaths = new Set([...Object.keys(before.modules), ...Object.keys(after.modules)]);
  for (const subpath of [...subpaths].sort()) {
    const previous = before.modules[subpath];
    const current = after.modules[subpath];
    if (previous === undefined || current === undefined) {
      changes.push(`${previous === undefined ? 'added' : 'removed'} module ${subpath}`);
      continue;
    }
    if (previous.target !== current.target || previous.declaration !== current.declaration) {
      changes.push(`changed the files of module ${subpath}`);
    }
    const prefix = subpath === '.' ? '' : `${subpath} `;
    const names = new Set([...Object.keys(previous.symbols), ...Object.keys(current.symbols)]);
    for (const symbol of [...names].sort()) {
      const was = previous.symbols[symbol];
      const is = current.symbols[symbol];
      if (was === undefined) changes.push(`added ${prefix}${symbol}`);
      else if (is === undefined) changes.push(`removed ${prefix}${symbol}`);
      else if (canonicalJson(was) !== canonicalJson(is)) changes.push(`changed ${prefix}${symbol}`);
    }
  }
  return changes;
}
