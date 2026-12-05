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

export const HTMLDetailsElement = {
  [Symbol.hasInstance](node) {
    return node?.localName === 'details';
  },
};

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

function withScope(node, selector, read) {
  const root = node.getRootNode();
  let attribute = 'data-ki-ssr-scope';
  while (
    selector.includes(attribute) ||
    node.hasAttribute(attribute) ||
    root.querySelector(`[${attribute}]`)
  ) {
    attribute += '-x';
  }
  node.setAttribute(attribute, '');
  try {
    return read(`[${attribute}]`);
  } finally {
    node.removeAttribute(attribute);
  }
}

/** Query inside the authored context with the same scope as Element.querySelectorAll. */
export function selectServerDom(selector, context, select, match) {
  const usesScope = selector.includes(':scope');
  if (!usesScope && !selector.includes(':dir(')) {
    return select(normalizeSelector(selector, context, ':not(*)'), context);
  }
  const scope = context.nodeType === 9 ? context.documentElement : context;
  const descendants = select('*', context);
  const read = (anchor) =>
    descendants.filter((node) => match(normalizeSelector(selector, node, anchor), node));
  return usesScope && scope.nodeType === 1 ? withScope(scope, selector, read) : read(':not(*)');
}

export function matchesServerDom(selector, node, match) {
  const read = (anchor) => match(normalizeSelector(selector, node, anchor), node);
  return selector.includes(':scope') ? withScope(node, selector, read) : read(':not(*)');
}
