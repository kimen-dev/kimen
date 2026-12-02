// What each ki-* component reads from the token sheet, and which ki-* tags it
// renders itself (spec 166). @kimen/tokens builds one self-contained token
// sheet per tag from this: the component sources of every token the tag reads,
// and those of its rendered and declared token dependencies, transitively.
//
// The styles are the ones the CEM CSS-property contract is derived from
// (readComponentCss), so the two can never disagree about what a component
// reads. The component's own scripts add the tokens it names in inline
// styles and the tags it renders: in JSX, with `h('ki-…')` or
// `document.createElement`, or from a tag name it assembles to stay out of
// Stencil's registration graph.
// Naming a tag only to query it (`closest`, `localName`) adds that tag's
// sources too: a slightly larger sheet, never a missing token.
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import ts from 'typescript';

import { readComponentMetadata } from '../../packages/elements/scripts/component-metadata.mjs';
import { readComponentCss } from './token-inventory.mjs';

const compareText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

// A read token: `var(--ki-…)`. A name that ends in `-` was cut by a template
// literal (`var(--ki-layout-spacing-${gap})`) and stands for every token with
// that prefix.
const READ_TOKEN = /var\(\s*(--ki-[a-z0-9-]+)/gu;
const RENDERED_TAG =
  /<(ki-[a-z0-9]+(?:-[a-z0-9]+)*)[\s/>]|(?:createElement|\bh)\(\s*['"](ki-[a-z0-9]+(?:-[a-z0-9]+)*)['"]/gu;
const OPTIONAL_COMPONENT_IMPORT = /\bimport\(\s*['"]kimen-optional:(ki-[a-z0-9-]+)['"]\s*\)/gu;
// A child kept out of Stencil's registration graph names its tag in pieces,
// `['ki', 'tooltip'].join('-')`, in a constant or in a function over a typed
// union (`childTag(name: 'link' | 'note')`). A constant's tag is rendered only
// where it is the tag argument of `h()` or `createElement()`; every name such
// a helper builds is rendered (it exists for nothing else). A component that
// assembles a name to recognise a slotted child (`localName === tag`) does
// not render it, and the page imports that child's sheet itself.
const PIECES = String.raw`\[\s*'ki'\s*,\s*((?:'[a-z0-9-]+'\s*,?\s*)+)\]\.join\(\s*'-'\s*\)`;
const RENDER_CALL = String.raw`(?:\bh|createElement)\(\s*`;
const JOINED_RENDER = new RegExp(RENDER_CALL + PIECES, 'gu');
const JOINED_CONSTANT = new RegExp(String.raw`\b(?:const|let)\s+(\w+)\s*=\s*` + PIECES, 'gu');
const JOINED_FUNCTION =
  /function\s+(\w+)\s*\(\s*(\w+)\s*:\s*(?:'[a-z0-9-]+'\s*\|?\s*)+\)[^{]*\{\s*return\s*\[\s*'ki'\s*,\s*\2\s*\]\.join\(\s*'-'\s*\)/gu;
const literals = (list) => [...list.matchAll(/'([a-z0-9-]+)'/gu)].map((match) => match[1]);

function renderedTags(script) {
  const tags = [
    ...[...script.matchAll(RENDERED_TAG)].map((match) => match[1] ?? match[2]),
    ...[...script.matchAll(OPTIONAL_COMPONENT_IMPORT)].map((match) => match[1]),
    ...[...script.matchAll(JOINED_RENDER)].map((match) => ['ki', ...literals(match[1])].join('-')),
  ];
  for (const [, name, pieces] of script.matchAll(JOINED_CONSTANT)) {
    if (new RegExp(`${RENDER_CALL}${name}\\b`, 'u').test(script)) {
      tags.push(['ki', ...literals(pieces)].join('-'));
    }
  }
  for (const [, name] of script.matchAll(JOINED_FUNCTION)) {
    // A helper that only builds tag names: every name it builds is rendered.
    const calls = new RegExp(`\\b${name}\\(\\s*'([a-z0-9-]+)'`, 'gu');
    for (const [, piece] of script.matchAll(calls)) tags.push(`ki-${piece}`);
  }
  return tags;
}
function jsxAttribute(element, name) {
  const attribute = element.attributes.properties.find(
    (attribute) =>
      ts.isJsxAttribute(attribute) &&
      ts.isIdentifier(attribute.name) &&
      attribute.name.text === name,
  );
  const value = attribute?.initializer;
  return value && ts.isJsxExpression(value) ? value.expression : value;
}

// Inspect the host and the primary JSX it renders. A neutral layout wrapper
// can contain the public button part. Other descendants belong to their own
// controls, such as a close button inside a dialog or a button in a landmark.
function rendersPrimaryButton(script, componentPart) {
  const file = ts.createSourceFile(
    'component.tsx',
    script,
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TSX,
  );
  return file.statements.some((statement) => {
    if (!ts.isClassDeclaration(statement)) return false;
    const methods = new Map(
      statement.members
        .filter(ts.isMethodDeclaration)
        .map((method) => [method.name.getText(file), method]),
    );
    const visiting = new Set();

    function childrenHaveButton(children, direct) {
      const rendered = children.filter(
        (child) => !ts.isJsxText(child) && (!ts.isJsxExpression(child) || child.expression),
      );
      const onlyRoot = direct && rendered.length === 1;
      return rendered.some((child) => isButton(child, onlyRoot));
    }

    function returnsButton(method, direct) {
      const visit = (node) => {
        if (ts.isReturnStatement(node)) return isButton(node.expression, direct);
        if (ts.isFunctionLike(node)) return false;
        return ts.forEachChild(node, (child) => visit(child) || undefined);
      };
      if (!method?.body || visiting.has(method)) return false;
      visiting.add(method);
      const found = visit(method.body);
      visiting.delete(method);
      return found;
    }

    function isButton(node, direct) {
      if (!node) return false;
      if (ts.isParenthesizedExpression(node) || ts.isJsxExpression(node)) {
        return isButton(node.expression, direct);
      }
      if (ts.isConditionalExpression(node)) {
        return isButton(node.whenTrue, direct) || isButton(node.whenFalse, direct);
      }
      if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
      ) {
        return isButton(node.right, direct);
      }
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.expression.kind === ts.SyntaxKind.ThisKeyword
      ) {
        return returnsButton(methods.get(node.expression.name.getText(file)), direct);
      }
      if (ts.isArrayLiteralExpression(node)) return childrenHaveButton(node.elements, direct);
      if (ts.isJsxFragment(node)) return childrenHaveButton(node.children, direct);
      if (!ts.isJsxElement(node) && !ts.isJsxSelfClosingElement(node)) return false;

      const element = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = element.tagName.getText(file);
      const role = jsxAttribute(element, 'role');
      const part = jsxAttribute(element, 'part');
      const roleName = role && ts.isStringLiteral(role) ? role.text : undefined;
      // With sibling roots, require the main control's part name. Secondary
      // controls such as a carousel's rotation button can also be siblings.
      const buttonPart =
        part &&
        ts.isStringLiteral(part) &&
        ['button', 'control', 'trigger', componentPart].includes(part.text);
      if ((direct || buttonPart) && (role ? roleName === 'button' : tag === 'button')) return true;
      if (!ts.isJsxElement(node)) return false;
      if (roleName && roleName !== 'none' && roleName !== 'presentation') return false;
      if (tag === 'Host') return childrenHaveButton(node.children, direct);
      if (!part && !role && (tag === 'div' || tag === 'span')) {
        return childrenHaveButton(node.children, false);
      }
      return false;
    }

    return returnsButton(methods.get('render'), true);
  });
}
const SCRIPT = /\.tsx?$/u;
// Tests, stories, galleries and declarations are not the component.
const NOT_THE_COMPONENT = /(?:\.spec|\.e2e|\.stories|\.d)\.tsx?$|(?:^|[\\/])gallery\.ts$/u;

async function scriptsBelow(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await scriptsBelow(path)));
    } else if (entry.isFile() && SCRIPT.test(entry.name) && !NOT_THE_COMPONENT.test(path)) {
      files.push(path);
    }
  }
  return files.sort(compareText);
}

/**
 * Every tag under `componentsRoot`, sorted, with the token names (or name
 * prefixes ending in `-`) its styles and scripts read and the other tags it
 * renders or declares as token dependencies. Registration uses rendered tags
 * only because token dependencies can include host-authored content.
 */
export async function readComponentTokenUsage({ componentsRoot, includeTokenDependencies = true }) {
  const cssByTag = await readComponentCss({ componentsRoot });
  const usage = new Map();
  for (const tag of Object.keys(cssByTag).sort(compareText)) {
    const componentRoot = join(componentsRoot, tag);
    const scripts = await Promise.all(
      (await scriptsBelow(componentRoot)).map((path) => readFile(path, 'utf8')),
    );
    const text = [cssByTag[tag], ...scripts].join('\n');
    const renders = new Set(
      scripts.flatMap(renderedTags).filter((tag) => Object.hasOwn(cssByTag, tag)),
    );
    // A slotted component can share the sheet without having its tokens read in CSS.
    if (includeTokenDependencies && existsSync(join(componentRoot, 'component.json'))) {
      const metadata = readComponentMetadata(componentRoot, tag);
      for (const dependency of metadata.tokenDependencies ?? []) renders.add(dependency);
    }
    renders.delete(tag);
    usage.set(tag, {
      tokens: new Set([...text.matchAll(READ_TOKEN)].map((match) => match[1])),
      renders,
      primaryButton: scripts.some((script) => rendersPrimaryButton(script, tag.slice(3))),
    });
  }
  return usage;
}

/** Shared player dependencies, available before Animation is built. */
export async function readSceneTokenUsage(playerDirectory) {
  const sources = await Promise.all(
    ['scene.css', 'scene-player.ts'].map((name) => readFile(join(playerDirectory, name), 'utf8')),
  );
  return {
    tokens: new Set(
      sources
        .join('\n')
        .matchAll(/(?:var\(\s*|getPropertyValue\(`)(--ki-[a-z0-9-]+)/gu)
        .map(([, token]) => token)
        .filter((token) => token !== '--ki-'),
    ),
    renders: new Set(['ki-alert', 'ki-button', 'ki-icon-button', 'ki-slider']),
  };
}
