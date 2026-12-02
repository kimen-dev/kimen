import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { gunzipSync } from 'node:zlib';
import ts from 'typescript';

// Both exports carry the same generated namespaces. This is the exact
// published v0.9.0 surface, extracted from the tagged public API snapshot.
// The historical declaration ledger still checks all earlier deltas.
const published = JSON.parse(
  gunzipSync(
    readFileSync(
      new URL('../../changes/api/accepted/0.9.0-elements-namespaces.json.gz', import.meta.url),
    ),
    { maxOutputLength: 1024 * 1024 },
  ).toString('utf8'),
);

function interfaces(source, namespaceName) {
  const file = ts.createSourceFile('components.d.ts', source, ts.ScriptTarget.Latest, true);
  const namespace = file.statements.find(
    (statement) => ts.isModuleDeclaration(statement) && statement.name.text === namespaceName,
  );
  if (!namespace?.body || !ts.isModuleBlock(namespace.body)) return new Map();
  return new Map(
    namespace.body.statements
      .filter(ts.isInterfaceDeclaration)
      .map((node) => [node.name.text, node]),
  );
}

function nameOf(member) {
  const name = member.name;
  return name && (ts.isIdentifier(name) || ts.isStringLiteral(name)) ? name.text : undefined;
}

function omitSpans(source, spans) {
  for (const [start, end] of spans.reverse()) {
    source = source.slice(0, start) + source.slice(end);
  }
  return source;
}

function addsOnlyOptionalMembers(before, after, namespaceName) {
  const { signature: previous, ...oldMetadata } = before;
  const { signature: current, ...newMetadata } = after;
  if (
    typeof previous !== 'string' ||
    typeof current !== 'string' ||
    previous === current ||
    !isDeepStrictEqual(oldMetadata, newMetadata) ||
    !isDeepStrictEqual(oldMetadata.kinds, ['namespace'])
  )
    return false;

  const oldInterfaces = interfaces(previous, namespaceName);
  const additions = [];
  for (const [name, declaration] of interfaces(current, namespaceName)) {
    const old = oldInterfaces.get(name);
    if (!old) continue;
    const existing = new Set(old.members.map(nameOf));
    for (const member of declaration.members) {
      const key = nameOf(member);
      if (key && !existing.has(key) && ts.isPropertySignature(member) && member.questionToken) {
        additions.push([member.getFullStart(), member.getEnd()]);
        existing.add(key);
      }
    }
  }
  // Comparing the rest verbatim keeps removals, type changes and other
  // namespace edits under the usual conservative signature policy.
  return additions.length > 0 && omitSpans(current, additions) === previous;
}

/** Recognize optional property additions to the two generated elements namespaces. */
export function hasCompatibleElementsNamespaceAddition(name, before, after, historical) {
  const namespace = name === 'Components' ? 'Components' : name === 'JSX' ? 'LocalJSX' : undefined;
  if (!namespace) return false;
  return historical
    ? addsOnlyOptionalMembers(published[name], after, namespace)
    : addsOnlyOptionalMembers(before, after, namespace);
}

const publishedJsx = interfaces(published.JSX.signature, 'LocalJSX');

/** Keep newly shipped optional JSX attributes optional in the exported attribute maps. */
export function normalizeNewJsxAttributes(source) {
  const current = interfaces(source, 'LocalJSX');
  const insertions = [];
  for (const [name, attributes] of current) {
    if (!name.endsWith('Attributes')) continue;
    const props = current.get(name.slice(0, -'Attributes'.length))?.members ?? [];
    const optional = new Set(
      props.filter((member) => ts.isPropertySignature(member) && member.questionToken).map(nameOf),
    );
    const publishedKeys = new Set(publishedJsx.get(name)?.members.map(nameOf));
    for (const attribute of attributes.members) {
      const key = nameOf(attribute);
      if (
        key &&
        optional.has(key) &&
        !publishedKeys.has(key) &&
        ts.isPropertySignature(attribute) &&
        !attribute.questionToken
      ) {
        insertions.push(attribute.name.getEnd());
      }
    }
  }
  for (const offset of insertions.reverse()) {
    source = source.slice(0, offset) + '?' + source.slice(offset);
  }
  return source;
}
