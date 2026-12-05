import { readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export const workspace = fileURLToPath(new URL('../../../', import.meta.url));
export const nativeRoot = fileURLToPath(new URL('../', import.meta.url));
const allowlist = JSON.parse(
  readFileSync(new URL('../shared-modules.json', import.meta.url), 'utf8'),
);
export const sharedAliases = Object.fromEntries(
  Object.entries(allowlist).map(([name, path]) => {
    if (!/^[a-z][a-z0-9-]*$/u.test(name)) throw new Error(`Invalid shared module name ${name}`);
    return [`#kimen-shared/${name}`, resolve(workspace, path)];
  }),
);

const isUnder = (root, path) => {
  const part = relative(root, path);
  return part !== '..' && !part.startsWith('../') && !isAbsolute(part);
};

// The catalog locks this audited ESM schema dependency. Only its mini API
// and the locale already used by the catalog may enter from shared code.
const catalogRoot = resolve(workspace, 'packages/catalog');
const schemaRoot = resolve(catalogRoot, 'node_modules/zod');
const schemaModules = new Map([
  ['zod/mini', 'mini/index.js'],
  ['zod/v4/locales/en.js', 'v4/locales/en.js'],
]);

export function sharedSchemaEntry(name, importer) {
  const subpath = schemaModules.get(name);
  if (!subpath || !isUnder(resolve(catalogRoot, 'src'), importer)) return undefined;
  const pkg = JSON.parse(readFileSync(resolve(schemaRoot, 'package.json'), 'utf8'));
  if (pkg.name !== 'zod' || pkg.version !== '4.6.7') {
    throw new Error('Review the catalog schema dependency before bundling a new version');
  }
  return realpathSync(resolve(schemaRoot, subpath));
}

export function isSharedSchemaSource(path) {
  return isUnder(realpathSync(schemaRoot), path) && /\.js$/u.test(path);
}

function assertNoSuppressions(file) {
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    false,
    ts.LanguageVariant.Standard,
    file.text,
  );
  for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
    if (
      (token === ts.SyntaxKind.SingleLineCommentTrivia ||
        token === ts.SyntaxKind.MultiLineCommentTrivia) &&
      /(?:@ts-(?:nocheck|ignore|expect-error)|eslint-(?:disable|enable)|(?:eslint|global|globals)\s)/u.test(
        scanner.getTokenText(),
      )
    ) {
      throw new Error(`Shared source contains a suppression directive: ${file.fileName}`);
    }
  }
}

function moduleReferences(file, check) {
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      check(node.moduleSpecifier);
    }
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
      check(node.argument.literal);
    if (ts.isExternalModuleReference(node) && node.expression) check(node.expression);
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    )
      check(node.arguments[0]);
    ts.forEachChild(node, visit);
  }
  visit(file);
}

export function checkSharedLogic({
  roots = Object.values(sharedAliases),
  sourceRoots = [
    resolve(workspace, 'packages/elements/src'),
    resolve(workspace, 'packages/catalog/src'),
  ],
  platform = fileURLToPath(new URL('shared-platform.d.ts', import.meta.url)),
} = {}) {
  const options = {
    allowJs: true,
    checkJs: true,
    strict: true,
    exactOptionalPropertyTypes: true,
    types: [],
    lib: ['lib.es2022.d.ts'],
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
  };
  const host = ts.createCompilerHost(options);
  const scopes = sourceRoots.map((root) => realpathSync(root));
  const pending = [...roots];
  const checked = new Set();
  while (pending.length) {
    const path = realpathSync(pending.pop());
    if (checked.has(path)) continue;
    if (!scopes.some((scope) => isUnder(scope, path)) || !/\.(?:[cm]?ts|[cm]?js)$/u.test(path))
      throw new Error(`Shared source escapes its portable roots: ${path}`);
    const file = host.getSourceFile(path, options.target);
    assertNoSuppressions(file);
    checked.add(path);
    if (
      file.libReferenceDirectives.length ||
      file.typeReferenceDirectives.length ||
      file.referencedFiles.length
    )
      throw new Error(`Shared source adds ambient dependencies: ${path}`);
    moduleReferences(file, (specifier) => {
      const name = specifier && ts.isStringLiteralLike(specifier) && specifier.text;
      if (name && sharedSchemaEntry(name, path) !== undefined) return;
      if (!name || !name.startsWith('.')) {
        const description = String(name).startsWith('@stencil/')
          ? 'Stencil'
          : 'external or dynamic';
        throw new Error(`Shared source imports ${description} dependency ${name}: ${path}`);
      }
      const dependency = ts.resolveModuleName(name, path, options, host).resolvedModule;
      if (!dependency) throw new Error(`Unresolved shared import ${name}: ${path}`);
      pending.push(dependency.resolvedFileName);
      // An adjacent declaration can hide a JavaScript implementation from TypeScript.
      const implementation = dependency.resolvedFileName.replaceAll(/\.d\.([cm]?)ts$/gu, '.$1js');
      if (implementation !== dependency.resolvedFileName && host.fileExists(implementation)) {
        pending.push(implementation);
      }
    });
  }
  const program = ts.createProgram([...checked, platform], options, host);
  const failures = ts.getPreEmitDiagnostics(program).filter(({ code, file, start, length }) => {
    // The existing icon registry has an untyped JS boundary. Its declaration
    // supplies public types. Continue checking its JS for missing globals.
    if (file?.fileName !== sharedAliases['#kimen-shared/icon-registry']) return true;
    if (code === 7006) return !['name', 'markup'].includes(file.text.slice(start, start + length));
    if (code === 7053) return !file.text.slice(start, start + length).includes('[registryKey]');
    return true;
  });
  if (failures.length) throw new Error(ts.formatDiagnostics(failures, host));
  return checked;
}
