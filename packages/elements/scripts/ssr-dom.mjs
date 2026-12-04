// The server takes one DOM snapshot. Browser subscriptions start on upgrade.
export class MutationObserver {
  observe() {
    return undefined;
  }
  disconnect() {
    return undefined;
  }
  takeRecords() {
    return [];
  }
}

export class HTMLDetailsElement {
  static [Symbol.hasInstance](node) {
    return node?.localName === 'details';
  }
}

// Quoted attribute values and escape sequences are ordinary selector text.
const selectorTokens =
  /\\.|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|:(scope|dir\((?:ltr|rtl)\)|focus-within|focus-visible|hover|modal|popover-open)(?![\w-])/gu;

function direction(node) {
  for (
    let ancestor = node;
    ancestor;
    ancestor = ancestor.parentElement ?? ancestor.getRootNode()?.host
  ) {
    const value = ancestor.getAttribute?.('dir')?.toLowerCase();
    if (value === 'rtl' || value === 'ltr') return value;
  }
  return 'ltr';
}

function normalizeSelector(selector, node, anchor) {
  return selector.replaceAll(selectorTokens, (token, pseudo) => {
    if (!pseudo) return token;
    if (pseudo === 'scope') return anchor;
    if (pseudo === 'dir(rtl)' || pseudo === 'dir(ltr)') {
      return pseudo === `dir(${direction(node)})` ? ':not(:not(*))' : ':not(*)';
    }
    // A server snapshot owns neither input focus nor a visual top layer.
    return ':not(*)';
  });
}

/** Query inside the authored context with the same scope as Element.querySelectorAll. */
export function selectServerDom(selector, context, select, match) {
  if (!selector.includes(':scope') && !selector.includes(':dir(')) {
    return select(normalizeSelector(selector, context, ':not(*)'), context);
  }
  const scope = context.nodeType === 9 ? context.documentElement : context;
  const descendants = select('*', context);
  if (!selector.includes(':scope') || scope.nodeType !== 1) {
    return descendants.filter((node) => match(normalizeSelector(selector, node, ':not(*)'), node));
  }

  let attribute = 'data-ki-ssr-scope';
  while (
    scope.hasAttribute(attribute) ||
    descendants.some((node) => node.hasAttribute(attribute))
  ) {
    attribute += '-x';
  }
  scope.setAttribute(attribute, '');
  try {
    return descendants.filter((node) =>
      match(normalizeSelector(selector, node, `[${attribute}]`), node),
    );
  } finally {
    scope.removeAttribute(attribute);
  }
}

export function matchesServerDom(selector, node, match) {
  return match(normalizeSelector(selector, node, ':not(:not(*))'), node);
}
