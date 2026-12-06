import { createDocument, createFragment } from '@stencil/core/mock-doc';
import { idReferences } from './ssr-id-references.mjs';
import { needsEnhancement } from './ssr-native-actions.mjs';
// The size test consumes the policy as a build input without a dependency on
// the React package build, which itself depends on Elements.
const slotUrlPolicy = new URL('../../react/src/slot-url-policy.ts', import.meta.url);

const documentStart = /^\s*(?:<!doctype\b|<html\b)/iu;
const authoredReferences = [
  ...idReferences,
  'ref',
  'target',
  'source-id',
  'lightbox',
  'lightbox-item',
];

function parse(markup) {
  return documentStart.test(markup) ? createDocument(markup) : createFragment(markup);
}

function booleanProp(type) {
  const members = type.split(' | ');
  return (
    members.includes('boolean') &&
    members.every((member) => member === 'boolean' || member === 'undefined' || member === 'null')
  );
}

export function* stateExamples(examples, components) {
  const sources = new Map();
  for (const example of examples) {
    const positions = new Map();
    for (const element of parse(example.markup).querySelectorAll('*')) {
      const tag = element.localName;
      if (!sources.has(tag)) sources.set(tag, []);
      const position = positions.get(tag) ?? 0;
      sources.get(tag).push({ example, element, position });
      positions.set(tag, position + 1);
    }
  }
  for (const { tag, props } of components) {
    const candidates = sources.get(tag);
    if (!candidates) continue;
    const preferred = candidates.filter(({ example }) =>
      example.name.includes(`/${tag}/usage/examples.md`),
    );
    const base = (preferred[0] ?? candidates[0]).example;
    const exposesOpen = props.some(({ attr, type }) => attr === 'open' && booleanProp(type));
    for (const { attr, type, values, default: initial } of props) {
      if (!attr) continue;
      const boolean = booleanProp(type);
      const variants = boolean
        ? initial !== 'false'
          ? ['', 'false']
          : ['']
        : (values ?? []).flatMap(({ value }) => (value === undefined ? [] : [String(value)]));
      for (const value of variants) {
        const exemplar = candidates.find(({ element }) => {
          const authored = element.getAttribute(attr);
          return authored === value || (boolean && value === '' && authored === 'true');
        });
        const example = exemplar?.example ?? base;
        const input = parse(example.markup);
        const host = input.querySelectorAll(tag)[exemplar?.position ?? 0];
        host.setAttribute(attr, value);
        if (exposesOpen && attr === 'mode') host.setAttribute('open', '');
        yield {
          name: `${example.name} [${tag} ${attr}=${JSON.stringify(value)}]`,
          markup: input.innerHTML,
        };
      }
    }
  }
}

function qualifyAuthoredIds(root, suffix) {
  const ids = new Map();
  const elements = root.querySelectorAll('*');
  for (const element of elements) {
    for (const attribute of ['id', 'source-id']) {
      const value = element.getAttribute(attribute);
      if (value) ids.set(value, `${value}-${suffix}`);
    }
  }
  for (const element of elements) {
    for (const attribute of ['id', ...authoredReferences]) {
      const value = element.getAttribute(attribute);
      if (value)
        element.setAttribute(
          attribute,
          value
            .split(/\s+/u)
            .map((id) => ids.get(id) ?? id)
            .join(' '),
        );
    }
    const href = element.getAttribute('href');
    if (href?.startsWith('#') && ids.has(href.slice(1)))
      element.setAttribute('href', '#' + ids.get(href.slice(1)));
  }
}

export function composeExample(markup, fullDocument) {
  const source = parse(markup);
  const copies = ['a', 'b'].map((suffix) => {
    const fragment = createFragment(source.body?.innerHTML ?? source.innerHTML);
    qualifyAuthoredIds(fragment, suffix);
    for (const [index, node] of fragment.querySelectorAll('*').entries()) {
      node.setAttribute('data-ssr-source', `${suffix}-${index}`);
    }
    return `<div data-ssr-example="${suffix}">${fragment.innerHTML}</div>`;
  });
  const body = copies.join('\n');
  if (!fullDocument) return body;
  const document = source.body
    ? source
    : createDocument(
        '<!doctype html><html lang="en"><head><title>Example</title></head><body></body></html>',
      );
  document.body.innerHTML = body;
  return document.innerHTML;
}

const invalidValue = /^(?:NaN|undefined|[+-]?Infinity|null)$/u;
const invalidInlineCss =
  /(?:^|[:;,\s(])(?:NaN|undefined|[+-]?Infinity|null)(?:[a-z%]+)?(?=$|[;,\s)])/u;
const fields = new Set(['input', 'textarea', 'button', 'select']);

function containsAuthoredValue(input, expected) {
  if (input === expected) return true;
  if (!input || !/^[{[]/u.test(input.trimStart())) return false;
  function contains(value) {
    if (value === null || typeof value !== 'object') return String(value) === expected;
    return Object.values(value).some(contains);
  }
  try {
    return contains(JSON.parse(input));
  } catch {
    return false;
  }
}

function visible(node) {
  return (
    !node.hasAttribute('hidden') &&
    !node.hasAttribute('popover') &&
    (node.localName !== 'dialog' || node.hasAttribute('open')) &&
    !/\bdisplay\s*:\s*none\b/iu.test(node.getAttribute('style') ?? '')
  );
}

export function firstPaintVisible(node) {
  for (let ancestor = node; ancestor?.nodeType === 1; ancestor = ancestor.parentElement) {
    if (!visible(ancestor)) return false;
  }
  return Boolean(node);
}

export async function checkFirstPaint(root, authored) {
  const { hasExecutableSlotUrl } = await import(slotUrlPolicy.href);
  const sources = new Map(
    (authored?.querySelectorAll('[data-ssr-source]') ?? []).map((node) => [
      node.getAttribute('data-ssr-source'),
      node,
    ]),
  );
  const failures = new Set();
  function inspectScope(
    scope,
    inheritedDisabled,
    scopeDisplayed = true,
    scopeInert = false,
    owner,
  ) {
    const elements = scope.querySelectorAll('*');
    const ids = new Map();
    for (const node of elements) {
      if (node.id) {
        if (ids.has(node.id)) failures.add(`duplicate id ${node.id}`);
        ids.set(node.id, node);
      }
    }
    function inspect(node, inherited, displayed, inert, nativeDisabled, parentSource) {
      const source = sources.get(node.getAttribute('data-ssr-source')) ?? parentSource;
      displayed &&= visible(node);
      inert ||= node.hasAttribute('inert');
      const authoredDisabled =
        node.hasAttribute('disabled') &&
        (!node.localName.startsWith('ki-') || node.getAttribute('disabled') !== 'false');
      const disabled = inherited || authoredDisabled;
      const style = node.getAttribute('style');
      if (
        style &&
        Array.from(style.matchAll(/([\w-]+):\s*([^;]+)/gu)).some(
          ([, name, value]) =>
            invalidInlineCss.test(value) &&
            source?.style.getPropertyValue(name).trim() !== value.trim(),
        )
      )
        failures.add(`${node.localName} invalid style="${style}"`);
      for (const { name, value } of node.attributes) {
        if (hasExecutableSlotUrl(node.localName, name, value))
          failures.add(`${node.localName} has an executable URL in ${name}`);
        if (invalidValue.test(value) && source?.getAttribute(name) !== value)
          failures.add(`${node.localName} invalid ${name}="${value}"`);
        if (idReferences.includes(name)) {
          for (const id of value.trim().split(/\s+/u)) {
            if (!id) continue;
            const target = ids.get(id);
            if (!target) failures.add(`${node.localName} unresolved ${name}="${id}"`);
            else if (node.closest('[data-ssr-example]') !== target.closest('[data-ssr-example]'))
              failures.add(`${node.localName} ${name}="${id}" resolves to another example`);
          }
        }
      }
      if (
        displayed &&
        !inert &&
        disabled &&
        fields.has(node.localName) &&
        !authoredDisabled &&
        !nativeDisabled
      ) {
        failures.add(`enabled ${node.localName} in disabled component`);
      }
      const generated = owner || /(?:^|\s)sc-ki-/u.test(node.getAttribute('class') ?? '');
      if (
        authored &&
        generated &&
        !node.hasAttribute('data-ssr-source') &&
        displayed &&
        !inert &&
        !disabled &&
        !nativeDisabled &&
        needsEnhancement(node) &&
        (node.localName === 'button' || node.hasAttribute('tabindex')) &&
        Number(node.getAttribute('tabindex')) >= 0
      ) {
        failures.add(`unavailable ${node.localName} is a tab stop`);
      }
      if (node.localName === 'template' && node.hasAttribute('shadowrootmode')) {
        inspectScope(node.content, disabled, displayed, inert, source);
        return;
      }
      for (const child of node.childNodes) {
        const value = child.nodeType === 3 && child.textContent.trim();
        if (
          value &&
          invalidValue.test(value) &&
          !containsAuthoredValue(source?.textContent.trim(), value) &&
          !Array.from(source?.attributes ?? []).some((attribute) =>
            containsAuthoredValue(attribute.value, value),
          )
        ) {
          failures.add(`${node.localName} invalid text "${value}"`);
        }
      }
      const legend =
        node.localName === 'fieldset'
          ? node.children.find((child) => child.localName === 'legend')
          : undefined;
      for (const child of node.children) {
        const inheritsFieldset =
          node.localName === 'fieldset' && authoredDisabled && child !== legend;
        const childDisabled = child === legend && authoredDisabled ? inherited : disabled;
        inspect(child, childDisabled, displayed, inert, nativeDisabled || inheritsFieldset, source);
      }
    }
    for (const node of scope.children)
      inspect(node, inheritedDisabled, scopeDisplayed, scopeInert, false, owner);
  }
  inspectScope(root, false);
  return [...failures];
}
