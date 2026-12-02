// @spec:290-component-landmarks
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, it } from 'vitest';

const bannedTags = new Set(['header', 'footer', 'main', 'aside']);
const bannedRoles = new Set(['banner', 'contentinfo', 'main', 'complementary']);
const shellPath = 'packages/elements/src/components/ki-app-shell/ki-app-shell.tsx';
const pageHeaderPath = 'packages/elements/src/components/ki-page-header/ki-page-header.tsx';

// This guard catches accidental landmarks. Deliberate obfuscation is outside its scope.
function documentLandmarks(path: string, source: string): string[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const options = { noResolve: true, noLib: true, types: [] };
  const host = {
    ...ts.createCompilerHost(options),
    getSourceFile: (name: string) => (name === path ? file : undefined),
  };
  const checker = ts.createProgram([path], options, host).getTypeChecker();
  const violations: string[] = [];

  const variants = (node: ts.Node | undefined, seen = new Set<ts.Node>()): ts.Node[] => {
    if (!node || seen.has(node)) return [];
    seen.add(node);
    if (
      ts.isJsxExpression(node) ||
      ts.isParenthesizedExpression(node) ||
      ts.isAsExpression(node) ||
      ts.isSatisfiesExpression(node) ||
      ts.isTypeAssertionExpression(node)
    ) {
      return variants(node.expression, seen);
    }
    if (ts.isConditionalExpression(node)) {
      return [...variants(node.whenTrue, seen), ...variants(node.whenFalse, seen)];
    }
    if (!ts.isIdentifier(node)) return [node];
    const symbol = ts.isShorthandPropertyAssignment(node.parent)
      ? checker.getShorthandAssignmentValueSymbol(node.parent)
      : checker.getSymbolAtLocation(node);
    const declaration = symbol?.valueDeclaration;
    if (
      declaration &&
      ts.isVariableDeclaration(declaration) &&
      (declaration.parent.flags & ts.NodeFlags.Const) !== 0
    )
      return variants(declaration.initializer, seen);
    return [node];
  };

  const words = (node: ts.Node | undefined) =>
    variants(node).flatMap((value) =>
      ts.isStringLiteralLike(value) || ts.isIdentifier(value) ? [value.text] : [],
    );

  const roles = (node: ts.Node | undefined): string[] =>
    variants(node).flatMap((choice) =>
      ts.isObjectLiteralExpression(choice)
        ? choice.properties.flatMap((property) => {
            if (ts.isSpreadAssignment(property)) return roles(property.expression);
            if (ts.isShorthandPropertyAssignment(property)) {
              return property.name.text === 'role' ? words(property.name) : [];
            }
            if (!ts.isPropertyAssignment(property)) return [];
            const name = property.name;
            return (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) && name.text === 'role'
              ? words(property.initializer)
              : [];
          })
        : [],
    );

  const report = (node: ts.Node, finding: string): void => {
    const { line } = file.getLineAndCharacterOfPosition(node.getStart(file));
    violations.push(`${path}:${String(line + 1)} ${finding}`);
  };

  const isStencilFactory = (expression: ts.Expression): boolean =>
    variants(expression).some((candidate) => {
      if (!ts.isIdentifier(candidate)) return false;
      const declaration = checker.getSymbolAtLocation(candidate)?.declarations?.[0];
      if (!declaration) return candidate.text === 'h';
      if (!ts.isImportSpecifier(declaration)) return false;
      const statement = declaration.parent.parent.parent;
      return (
        (declaration.propertyName ?? declaration.name).text === 'h' &&
        ts.isImportDeclaration(statement) &&
        ts.isStringLiteral(statement.moduleSpecifier) &&
        statement.moduleSpecifier.text === '@stencil/core'
      );
    });

  const inspect = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attributes = node.attributes.properties;
      const attr = (name: string) =>
        attributes.find(
          (item): item is ts.JsxAttribute =>
            ts.isJsxAttribute(item) && item.name.getText(file) === name,
        );
      const part = words(attr('part')?.initializer);
      const shell = path === shellPath;
      for (const tag of words(node.tagName)) {
        const suppliedByShell =
          shell &&
          ((tag === 'header' && words(attr('class')?.initializer).includes('header-content')) ||
            (tag === 'aside' && part.includes('aside')));
        const pageHeader = path === pageHeaderPath && part.includes('header') && tag === 'header';
        if (bannedTags.has(tag) && !suppliedByShell && !pageHeader) report(node, `<${tag}>`);
      }
      const explicitRoles = [
        ...words(attr('role')?.initializer),
        ...attributes.flatMap((item) =>
          ts.isJsxSpreadAttribute(item) ? roles(item.expression) : [],
        ),
      ];
      for (const role of explicitRoles.flatMap((token) => token.split(/\s+/u))) {
        if (bannedRoles.has(role) && !(shell && role === 'main' && part.includes('main'))) {
          report(node, `role="${role}"`);
        }
      }
    } else if (ts.isCallExpression(node) && isStencilFactory(node.expression)) {
      const [tagExpression, props] = node.arguments;
      for (const tag of words(tagExpression)) if (bannedTags.has(tag)) report(node, `<${tag}>`);
      for (const role of roles(props).flatMap((token) => token.split(/\s+/u))) {
        if (bannedRoles.has(role)) report(node, `role="${role}"`);
      }
    }
    ts.forEachChild(node, inspect);
  };
  inspect(file);
  return violations;
}

// Parsing every component template takes longer as the component count grows,
// and a loaded CI runner takes several seconds. The limit only catches a hang.
const sourceScanOptions = { timeout: 20_000 };

it('S1: component templates leave document landmarks to the page', sourceScanOptions, () => {
  const root = fileURLToPath(new URL('../../../', import.meta.url));
  const sources = globSync('packages/{elements,animation}/src/**/*.tsx', {
    cwd: root,
    exclude: ['**/*.stories.tsx', '**/*.spec.tsx'],
  });
  expect(sources.length).toBeGreaterThan(0);

  const violations = sources
    .sort()
    .flatMap((path) => documentLandmarks(path, readFileSync(join(root, path), 'utf8')));
  expect(violations).toEqual([]);
});

it('S1: rejects aliased tags and explicit document landmark roles', () => {
  const source = `
    const Header = 'header' as const;
    const Footer = visible ? 'footer' : 'div';
    const Other = Header;
    <Header />;
    <div role="unknown banner" />;
    <Footer />;
    <div role={visible ? 'complementary' : undefined} />;
    h(Other, { role: 'main' });
    <div {...(visible ? { role: 'contentinfo' } : {})} />;
    <nav aria-label="Primary" />;
    const role = 'banner';
    <div {...{ role }} />;
    import { h as create } from '@stencil/core';
    create('header', {});
    {
      const h = create;
      h('footer', {});
    }
  `;
  expect(documentLandmarks('fixture.tsx', source)).toEqual([
    'fixture.tsx:5 <header>',
    'fixture.tsx:6 role="banner"',
    'fixture.tsx:7 <footer>',
    'fixture.tsx:8 role="complementary"',
    'fixture.tsx:9 <header>',
    'fixture.tsx:9 role="main"',
    'fixture.tsx:10 role="contentinfo"',
    'fixture.tsx:13 role="banner"',
    'fixture.tsx:15 <header>',
    'fixture.tsx:18 <footer>',
  ]);
});
