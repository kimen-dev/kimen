import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';

const components = new URL('../dist/components/', import.meta.url);

function staticModules(entry: string, visited = new Set<string>()): Set<string> {
  if (visited.has(entry)) return visited;
  visited.add(entry);
  const source = ts.createSourceFile(
    entry,
    readFileSync(new URL(entry, components), 'utf8'),
    ts.ScriptTarget.Latest,
  );
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue;
    const specifier = statement.moduleSpecifier;
    if (specifier && ts.isStringLiteral(specifier) && specifier.text.startsWith('./')) {
      staticModules(basename(specifier.text), visited);
    }
  }
  return visited;
}

it('keeps standalone table behavior and optional grid features out of the initial DataTable entry', () => {
  const modules = staticModules('ki-data-table.js');
  const optional =
    /^(?:glyph-)?ki-(?:table|menu(?:-item)?|avatar|badge|format-(?:date|number))\d*\.js$/u;
  expect([...modules].filter((module) => optional.test(module))).toEqual([]);
});
