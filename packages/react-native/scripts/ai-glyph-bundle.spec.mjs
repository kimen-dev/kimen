import ts from 'typescript';
import { expect, it } from 'vitest';
import { bundleNativeEntry } from './size.mjs';

it('includes exactly the three copy feedback registrations in the production consumer', () => {
  const bundle = bundleNativeEntry('./ki-copy-button');
  const source = ts.createSourceFile(
    'consumer.js',
    bundle.outputFiles[0].text,
    ts.ScriptTarget.Latest,
  );
  const registrations = [];

  function visit(node) {
    if (ts.isCallExpression(node) && node.arguments.length === 2) {
      const [name, markup] = node.arguments;
      if (
        ts.isStringLiteralLike(name) &&
        ts.isStringLiteralLike(markup) &&
        markup.text.startsWith('<')
      ) {
        registrations.push(name.text);
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
  expect(registrations.sort()).toEqual(['check', 'circle-alert', 'copy']);
});
