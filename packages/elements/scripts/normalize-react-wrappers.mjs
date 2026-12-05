// Point Stencil's generated wrappers at the current component declarations
// and at Kimen's runtime before TypeScript emits declarations and source maps.
import { readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

import { COMPONENT_TAG, readComponentFormBindings } from './component-metadata.mjs';
import requiredEvents from './react-required-events.json' with { type: 'json' };

// Required keys from the pre-controlled-controls wrapper contract remain
// required for consumers reading those maps. New keys are optional in the
// exported maps, while registration and callback inference use every key.
function optionalEventKeys(parsed, replacements) {
  const optionalMaps = new Set();
  for (const statement of parsed.statements) {
    if (
      !ts.isTypeAliasDeclaration(statement) ||
      !statement.name.text.endsWith('Events') ||
      !ts.isTypeLiteralNode(statement.type)
    )
      continue;
    const name = statement.name.text;
    const required = requiredEvents[name] ?? [];
    for (const member of statement.type.members) {
      if (!ts.isPropertySignature(member) || !ts.isIdentifier(member.name)) continue;
      if (required.includes(member.name.text)) continue;
      optionalMaps.add(name);
      if (!member.questionToken) replacements.push([member.name.end, member.name.end, '?']);
    }
  }
  function visit(node) {
    if (
      ts.isTypeReferenceNode(node) &&
      ts.isIdentifier(node.typeName) &&
      optionalMaps.has(node.typeName.text)
    ) {
      const parent = node.parent;
      if (!(ts.isTypeReferenceNode(parent) && parent.typeName.getText(parsed) === 'Required')) {
        replacements.push([node.getStart(parsed), node.end, `Required<${node.typeName.text}>`]);
      }
    }
    ts.forEachChild(node, visit);
  }
  if (optionalMaps.size) visit(parsed);
}

// A reflected prop can still be application state. Only these presentation
// props are approved for initial HTML. Read their attribute names from CEM.
const initialPresentation = {
  'ki-avatar': ['size'],
  'ki-card': ['variant'],
  'ki-empty-state': ['size', 'surface'],
};

export function initialPresentationByTag(manifest) {
  const declarations = manifest.modules.flatMap((module) => module.declarations ?? []);
  return new Map(
    Object.entries(initialPresentation).map(([tag, keys]) => {
      const declaration = declarations.find((entry) => entry.tagName === tag);
      const attributes = keys.map((key) => {
        const field = declaration?.members?.find((member) => member.name === key);
        if (field?.reflects !== true || typeof field.attribute !== 'string') {
          throw new Error(`React initial HTML: ${tag}.${key} must reflect a CEM attribute`);
        }
        return [key, field.attribute];
      });
      return [tag, Object.fromEntries(attributes)];
    }),
  );
}

export function normalizeReactWrapper(
  source,
  file,
  mutableProps = [],
  propDefaults = {},
  propAttributes = {},
  initialAttributes = {},
) {
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const replacements = [];
  for (const statement of parsed.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const module = statement.moduleSpecifier;
    if (!ts.isStringLiteral(module)) continue;
    if (module.text === '@kimen/elements') {
      if (!statement.importClause?.isTypeOnly) {
        throw new Error(`React wrapper ${file} has a runtime import from the frozen package root`);
      }
      replacements.push([
        module.getStart(parsed) + 1,
        module.end - 1,
        '@kimen/elements/components',
      ]);
    }
    if (module.text === '@stencil/react-output-target/runtime') {
      replacements.push([module.getStart(parsed) + 1, module.end - 1, './runtime.js']);
    }
  }
  optionalEventKeys(parsed, replacements);
  const options = [];
  if (Object.keys(initialAttributes).length) options.push(['initialAttributes', initialAttributes]);
  if (mutableProps.length) options.push(['mutableProps', mutableProps]);
  // A single literal keeps generated source maps from mapping every field.
  if (Object.keys(propDefaults).length || Object.keys(propAttributes).length) {
    options.push([
      'propResetData',
      JSON.stringify({ defaults: propDefaults, attributes: propAttributes }),
    ]);
  }
  if (options.length) {
    const visit = (node) => {
      if (
        ts.isObjectLiteralExpression(node) &&
        ts.isCallExpression(node.parent) &&
        ts.isIdentifier(node.parent.expression) &&
        node.parent.expression.text === 'createComponent'
      ) {
        const tag = node.properties.find((member) => member.name?.getText(parsed) === 'tagName');
        const missing = [];
        for (const [key, value] of options) {
          const metadata = node.properties.find((member) => member.name?.getText(parsed) === key);
          const option = `${key}: ${JSON.stringify(value)}`;
          if (metadata) replacements.push([metadata.getStart(parsed), metadata.end, option]);
          else missing.push(option);
        }
        if (tag && missing.length)
          replacements.push([tag.end, tag.end, `,\n    ${missing.join(',\n    ')}`]);
      }
      ts.forEachChild(node, visit);
    };
    visit(parsed);
  }
  let normalized = source;
  for (const [start, end, value] of replacements.sort(([a], [b]) => b - a)) {
    normalized = normalized.slice(0, start) + value + normalized.slice(end);
  }
  return normalized
    .replace(/^import React from 'react';\n/mu, '')
    .replace(
      /^ {4}\/\/ @ts-ignore - ignore potential React type mismatches[^\n]*\n {4}react: React,\n/mu,
      '',
    );
}

function literalDefault(text) {
  if (text === undefined || text === 'undefined') return undefined;
  const [statement] = ts.createSourceFile('default.ts', text, ts.ScriptTarget.Latest).statements;
  if (statement && ts.isExpressionStatement(statement)) {
    const expression = statement.expression;
    if (ts.isStringLiteralLike(expression)) return expression.text;
    if (ts.isNumericLiteral(expression)) return Number(expression.text);
    if (expression.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (expression.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (expression.kind === ts.SyntaxKind.NullKeyword) return null;
    if (ts.isArrayLiteralExpression(expression) && expression.elements.length === 0) return [];
  }
  return undefined;
}

export function reactPropResets(props, mutable) {
  const defaults = {};
  const attributes = {};
  for (const { name, attr, default: text } of props) {
    if (mutable.has(name)) continue;
    const value = literalDefault(text);
    if (value !== undefined) defaults[name] = value;
    else if (attr && attr !== name) attributes[name] = attr;
  }
  return [defaults, attributes];
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const wrappersDirectory = fileURLToPath(new URL('../../react/src/', import.meta.url));
  const manifest = JSON.parse(
    readFileSync(new URL('../generated/custom-elements.json', import.meta.url), 'utf8'),
  );
  const attributes = initialPresentationByTag(manifest);
  const componentsDirectory = fileURLToPath(new URL('../src/components/', import.meta.url));
  const docs = JSON.parse(readFileSync(new URL('../generated/docs.json', import.meta.url), 'utf8'));
  const mutableProps = new Map(
    docs.components.map(({ tag, props }) => [
      tag,
      new Set(props.filter(({ mutable }) => mutable).map(({ name }) => name)),
    ]),
  );
  for (const { prop, tags } of readComponentFormBindings(componentsDirectory)) {
    for (const tag of tags) mutableProps.get(tag)?.add(prop);
  }
  const propsByTag = new Map(docs.components.map(({ tag, props }) => [tag, props]));
  for (const file of readdirSync(wrappersDirectory).sort()) {
    if (!file.endsWith('.ts') || !COMPONENT_TAG.test(file.slice(0, -3))) continue;
    const tag = file.slice(0, -3);
    const mutable = mutableProps.get(tag) ?? new Set();
    const path = join(wrappersDirectory, file);
    const source = readFileSync(path, 'utf8');
    const normalized = normalizeReactWrapper(
      source,
      file,
      [...mutable].sort(),
      ...reactPropResets(propsByTag.get(tag) ?? [], mutable),
      attributes.get(tag),
    );
    if (normalized !== source) writeFileSync(path, normalized);
  }
}
