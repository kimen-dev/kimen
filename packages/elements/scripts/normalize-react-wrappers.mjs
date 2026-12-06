// Point Stencil's generated wrappers at the current component declarations
// and at Kimen's runtime before TypeScript emits declarations and source maps.
import { readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

import { COMPONENT_TAG, readComponentFormBindings } from './component-metadata.mjs';
import controlledPropAudit from './react-controlled-props.json' with { type: 'json' };
import requiredEvents from './react-required-events.json' with { type: 'json' };

// Stencil permits internal writes for configuration, aliases and composition.
// React controls only state written in response to a user action.
const configurationProps = new Set(['disabled', 'required', 'readonly', 'readOnly', 'name']);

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

function literalValue(node) {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) {
    if (ts.isNumericLiteral(node.operand)) return -Number(node.operand.text);
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isIdentifier(node) && node.text === 'undefined') return undefined;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literalValue);
  if (ts.isObjectLiteralExpression(node) && node.properties.length === 0) return {};
  throw new Error('expected a literal');
}

function propDefault(tag, prop) {
  const expression = prop.default?.startsWith('this.')
    ? prop.docsTags.find(({ name }) => name === 'default')?.text
    : prop.default;
  try {
    if (expression === undefined) throw new Error('missing @default');
    const source = ts.createSourceFile('default.ts', `(${expression})`, ts.ScriptTarget.Latest);
    const [statement] = source.statements;
    if (
      !ts.isExpressionStatement(statement) ||
      !ts.isParenthesizedExpression(statement.expression)
    ) {
      throw new Error('expected a default expression');
    }
    return literalValue(statement.expression.expression);
  } catch (error) {
    throw new Error(`Cannot generate the React reset value for ${tag}.${prop.name}`, {
      cause: error,
    });
  }
}

function reactControlledProps(tag, props, formValue) {
  const candidates = props.filter(({ mutable }) => mutable).map(({ name }) => name);
  const audit = controlledPropAudit[tag] ?? {};
  const difference = [
    ...candidates.filter((name) => !Object.hasOwn(audit, name)),
    ...Object.keys(audit).filter((name) => !candidates.includes(name)),
  ];
  if (difference.length) {
    throw new Error(`React controlled-prop audit differs for ${tag}: ${difference.join(', ')}`);
  }
  const mutable = candidates.filter((name) => audit[name]);
  const flag = mutable.find((name) => configurationProps.has(name));
  if (flag) throw new Error(`React cannot control configuration prop ${tag}.${flag}`);
  return new Set(formValue ? [...mutable, formValue] : mutable);
}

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

export function normalizeReactWrapper(source, file, props = [], initialAttributes = {}, formValue) {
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
  const tag = file.slice(0, -3);
  const controlled = reactControlledProps(tag, props, formValue);
  const mutableProps = [...controlled].sort();
  const [propDefaults, propAttributes] = reactPropResets(props, controlled, tag);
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

function reactPropResets(props, controlled, tag) {
  const defaults = {};
  const attributes = {};
  for (const prop of props) {
    const { name, attr, default: text } = prop;
    if (controlled.has(name)) continue;
    if (text !== undefined) {
      const value = propDefault(tag, prop);
      if (value !== undefined) {
        defaults[name] = value;
        continue;
      }
    }
    const reflectedName = name.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);
    if (attr !== reflectedName) attributes[name] = attr ?? null;
  }
  return [defaults, attributes];
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const wrappersDirectory = fileURLToPath(new URL('../../react/src/', import.meta.url));
  const { components } = JSON.parse(
    readFileSync(new URL('../generated/docs.json', import.meta.url), 'utf8'),
  );
  const manifest = JSON.parse(
    readFileSync(new URL('../generated/custom-elements.json', import.meta.url), 'utf8'),
  );
  const attributes = initialPresentationByTag(manifest);
  const componentsDirectory = fileURLToPath(new URL('../src/components/', import.meta.url));
  const formValues = new Map(
    readComponentFormBindings(componentsDirectory).flatMap(({ prop, tags }) =>
      tags.map((tag) => [tag, prop]),
    ),
  );
  const componentProps = new Map(components.map(({ tag, props }) => [tag, props]));
  for (const file of readdirSync(wrappersDirectory).sort()) {
    const tag = file.slice(0, -3);
    if (!file.endsWith('.ts') || !COMPONENT_TAG.test(tag)) continue;
    const path = join(wrappersDirectory, file);
    const source = readFileSync(path, 'utf8');
    const normalized = normalizeReactWrapper(
      source,
      file,
      componentProps.get(tag),
      attributes.get(tag),
      formValues.get(tag),
    );
    if (normalized !== source) writeFileSync(path, normalized);
  }
}
