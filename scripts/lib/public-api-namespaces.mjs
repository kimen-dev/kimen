import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { gunzipSync } from 'node:zlib';
import ts from 'typescript';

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

function manuallyReflects(member) {
  return ts.getJSDocTags(member).some((tag) => tag.tagName.text === 'attributeReflects');
}

function withoutTrailingUndefined(type) {
  if (!type || !ts.isUnionTypeNode(type)) return type?.end;
  return type.types.at(-1)?.kind === ts.SyntaxKind.UndefinedKeyword
    ? type.types.at(-2)?.end
    : type.end;
}

export function normalizeOptionalReflectingClassMembers(source) {
  const file = ts.createSourceFile('component.d.ts', source, ts.ScriptTarget.Latest, true);
  const edits = [];
  for (const statement of file.statements) {
    if (!ts.isClassDeclaration(statement)) continue;
    const constructor = statement.members.find(ts.isConstructorDeclaration);
    let normalizedAccessor = false;
    for (const getter of statement.members) {
      if (!ts.isGetAccessorDeclaration(getter) || !manuallyReflects(getter)) continue;
      const setter = statement.members.find(
        (member) => ts.isSetAccessorDeclaration(member) && nameOf(member) === nameOf(getter),
      );
      const typeEnd = withoutTrailingUndefined(getter.type);
      if (!getter.type || typeEnd === undefined || !setter) {
        throw new Error(`Invalid optional reflected accessor ${nameOf(getter)}`);
      }
      edits.push([
        getter.getStart(file),
        getter.end,
        `${getter.name.getText(file)}?: ${source.slice(getter.type.getStart(file), typeEnd)};`,
      ]);
      edits.push([setter.getFullStart(), setter.end, '']);
      normalizedAccessor = true;
    }
    // A parameterless constructor used to initialize the accessor has the
    // same public type as the class's implicit constructor.
    if (normalizedAccessor && constructor?.parameters.length === 0) {
      edits.push([constructor.getFullStart(), constructor.end, '']);
    }
  }
  for (const [start, end, value] of edits.sort(([a], [b]) => b - a)) {
    source = source.slice(0, start) + value + source.slice(end);
  }
  return source;
}

function omitSpans(source, spans) {
  for (const [start, end] of spans.reverse()) {
    source = source.slice(0, start) + source.slice(end);
  }
  return source;
}

/** Separate addressable interface members from export, namespace and interface headers. */
export function projectInterfaceMembers(signature) {
  const parse = (source) =>
    ts.createSourceFile('signature.d.ts', source, ts.ScriptTarget.Latest, true);
  const file = parse(signature);
  const printer = ts.createPrinter({ removeComments: true });
  const print = (node) => printer.printNode(ts.EmitHint.Unspecified, node, file);
  const interfaces = new Map();
  const spans = [];

  function visit(statements, scope) {
    for (const statement of statements) {
      if (ts.isModuleDeclaration(statement) && statement.body) {
        const body = ts.isModuleBlock(statement.body)
          ? statement.body.statements
          : [statement.body];
        visit(body, [...scope, statement.name.text]);
      }
      if (!ts.isInterfaceDeclaration(statement)) continue;
      const path = [...scope, statement.name.text];
      const key = JSON.stringify(path);
      if (!interfaces.has(key)) interfaces.set(key, { path, headers: [], properties: new Map() });
      const entry = interfaces.get(key);
      const other = [];
      for (const member of statement.members) {
        if (!ts.isPropertySignature(member) && !ts.isMethodSignature(member)) {
          other.push(member);
          continue;
        }
        const name = nameOf(member) ?? member.name.getText(file);
        if (!entry.properties.has(name))
          entry.properties.set(name, { signatures: [], optional: true });
        const property = entry.properties.get(name);
        property.signatures.push(print(member));
        property.optional &&= Boolean(member.questionToken);
      }
      entry.headers.push(
        print(
          ts.factory.updateInterfaceDeclaration(
            statement,
            statement.modifiers,
            statement.name,
            statement.typeParameters,
            statement.heritageClauses,
            other,
          ),
        ),
      );
      spans.push([statement.getFullStart(), statement.end]);
    }
  }

  visit(file.statements, []);
  return { interfaces, rest: printer.printFile(parse(omitSpans(signature, spans))) };
}

function optionalAdditions(old, declaration) {
  const existing = new Set(old.members.map(nameOf));
  const additions = [];
  for (const member of declaration.members) {
    const key = nameOf(member);
    const publicProperty =
      ts.isPropertySignature(member) ||
      (ts.isPropertyDeclaration(member) &&
        (member.modifiers ?? []).every(
          ({ kind }) =>
            kind === ts.SyntaxKind.PublicKeyword || kind === ts.SyntaxKind.ReadonlyKeyword,
        ));
    if (key && !existing.has(key) && publicProperty && member.questionToken) {
      additions.push([member.getFullStart(), member.getEnd()]);
      existing.add(key);
    }
  }
  return additions;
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
    additions.push(...optionalAdditions(old, declaration));
  }
  // Comparing the rest verbatim keeps removals, type changes and other
  // namespace edits under the usual conservative signature policy.
  return additions.length > 0 && omitSpans(current, additions) === previous;
}

/** Recognize optional property additions to the two generated elements namespaces. */
export function hasCompatibleElementsNamespaceAddition(name, before, after) {
  const namespace = name === 'Components' ? 'Components' : name === 'JSX' ? 'LocalJSX' : undefined;
  return Boolean(namespace && addsOnlyOptionalMembers(before, after, namespace));
}

// Stencil emits getters as required properties, even when the accessor
// accepts omission and the property had already shipped as optional.
function normalizeOptionalReflectingAccessors(source) {
  const jsx = interfaces(source, 'LocalJSX');
  const reflecting = new Map(
    [...jsx].map(([name, node]) => [
      name,
      new Set(node.members.filter(manuallyReflects).map(nameOf)),
    ]),
  );
  const edits = [];
  for (const [name, node] of [...interfaces(source, 'Components'), ...jsx]) {
    const attributeMap = name.endsWith('Attributes');
    const props = reflecting.get(attributeMap ? name.slice(0, -'Attributes'.length) : name);
    if (!props?.size) continue;
    for (const member of node.members) {
      if (!ts.isPropertySignature(member) || !props.has(nameOf(member))) continue;
      if (!attributeMap && !member.questionToken)
        edits.push([member.name.end, member.name.end, '?']);
      const type = member.type;
      const typeEnd = withoutTrailingUndefined(type);
      if (type && typeEnd !== undefined && typeEnd !== type.end)
        edits.push([typeEnd, type.end, '']);
    }
  }
  for (const [start, end, value] of edits.sort(([a], [b]) => b - a)) {
    source = source.slice(0, start) + value + source.slice(end);
  }
  return source;
}

/** Allow optional instance properties on existing legacy element classes. */
export function hasCompatibleElementsClassAddition(before, after) {
  const { signature: previous, ...oldMetadata } = before;
  const { signature: current, ...newMetadata } = after;
  if (
    !isDeepStrictEqual(oldMetadata, newMetadata) ||
    !isDeepStrictEqual(oldMetadata.kinds, ['type', 'value'])
  ) {
    return false;
  }
  const oldClass = ts.createSourceFile('component.d.ts', previous, ts.ScriptTarget.Latest, true)
    .statements[0];
  const newClass = ts.createSourceFile('component.d.ts', current, ts.ScriptTarget.Latest, true)
    .statements[0];
  if (
    !oldClass ||
    !newClass ||
    !ts.isClassDeclaration(oldClass) ||
    !ts.isClassDeclaration(newClass)
  ) {
    return false;
  }
  const existing = new Set(oldClass.members.map(nameOf));
  const additions = [];
  for (const member of newClass.members) {
    const key = nameOf(member);
    if (
      key &&
      !existing.has(key) &&
      ts.isPropertyDeclaration(member) &&
      member.questionToken &&
      !member.modifiers?.length
    ) {
      additions.push([member.getFullStart(), member.getEnd()]);
      existing.add(key);
    }
  }
  return additions.length > 0 && omitSpans(current, additions) === previous;
}

/** An exported interface can gain optional fields without requiring changes from its callers. */
export function hasCompatibleInterfaceAddition(before, after) {
  return addsOnlyOptionalProperties(before, after, ['type'], ts.isInterfaceDeclaration);
}

export function hasCompatibleClassAddition(before, after) {
  return addsOnlyOptionalProperties(before, after, ['type', 'value'], ts.isClassDeclaration);
}

function addsOnlyOptionalProperties(before, after, kinds, isDeclaration) {
  const { signature: previous, ...oldMetadata } = before;
  const { signature: current, ...newMetadata } = after;
  if (!isDeepStrictEqual(oldMetadata, newMetadata) || !isDeepStrictEqual(oldMetadata.kinds, kinds))
    return false;
  const parse = (source) =>
    ts.createSourceFile('detail.d.ts', source, ts.ScriptTarget.Latest, true).statements;
  const [old, ...oldRest] = parse(previous);
  const [declaration, ...rest] = parse(current);
  if (
    !old ||
    !declaration ||
    oldRest.length ||
    rest.length ||
    !isDeclaration(old) ||
    !isDeclaration(declaration)
  )
    return false;
  const additions = optionalAdditions(old, declaration);
  return additions.length > 0 && omitSpans(current, additions) === previous;
}

/** Keep newly shipped optional JSX attributes optional in the exported attribute maps. */
export function normalizeNewJsxAttributes(source) {
  source = normalizeOptionalReflectingAccessors(source);
  // Retain the required keys that shipped before the normalizer existed.
  // This inventory is used for generation only, never for API classification.
  const published = JSON.parse(
    gunzipSync(
      readFileSync(
        new URL('../../changes/api/accepted/0.9.0-elements-namespaces.json.gz', import.meta.url),
      ),
      { maxOutputLength: 1024 * 1024 },
    ).toString('utf8'),
  );
  const publishedJsx = interfaces(published.JSX.signature, 'LocalJSX');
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
