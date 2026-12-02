// @spec:290-component-landmarks
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, it } from 'vitest';

it('S1: component templates leave document landmarks to the page', () => {
  const root = fileURLToPath(new URL('../../../', import.meta.url));
  const sources = globSync('packages/{elements,animation}/src/**/*.tsx', {
    cwd: root,
    exclude: ['**/*.stories.tsx', '**/*.spec.tsx'],
  });
  expect(sources.length).toBeGreaterThan(0);

  const landmarks = new Set(['header', 'footer', 'main', 'aside']);
  const violations: string[] = [];
  for (const path of sources.sort()) {
    const file = ts.createSourceFile(
      path,
      readFileSync(join(root, path), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    const inspect = (node: ts.Node): void => {
      let tag: string | undefined;
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        tag = node.tagName.getText(file);
      } else if (ts.isCallExpression(node) && node.expression.getText(file) === 'h') {
        const [name] = node.arguments;
        if (name && ts.isStringLiteralLike(name)) tag = name.text;
      }
      if (tag && landmarks.has(tag)) {
        const { line } = file.getLineAndCharacterOfPosition(node.getStart(file));
        violations.push(`${path}:${String(line + 1)} <${tag}>`);
      }
      ts.forEachChild(node, inspect);
    };
    inspect(file);
  }

  expect(violations).toEqual([]);
});
