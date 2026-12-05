const shell = new Set(['style', 'script', 'meta', 'base']);

const inline = new Set([
  'a',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'cite',
  'code',
  'em',
  'i',
  'kbd',
  'mark',
  'q',
  's',
  'samp',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'time',
  'u',
  'var',
]);

function hidden(node) {
  return (
    node.hasAttribute('hidden') ||
    node.hasAttribute('popover') ||
    (node.localName === 'dialog' && !node.hasAttribute('open')) ||
    (node.localName === 'input' && node.getAttribute('type') === 'hidden') ||
    /\bdisplay\s*:\s*none\b/iu.test(node.getAttribute('style') ?? '')
  );
}

function slotsFor(host, template, outer) {
  const slots = new Map();
  for (const child of host.childNodes) {
    if (child === template || ![1, 3].includes(child.nodeType)) continue;
    const name = child.nodeType === 1 ? (child.getAttribute('slot') ?? '') : '';
    if (!slots.has(name)) slots.set(name, []);
    slots.get(name).push(child);
  }
  return { slots, outer, seen: new Set() };
}

/** The parser's composed tree, with CSS delivery and Stencil bookkeeping removed. */
export function flattenedTree(root) {
  function children(nodes, frame, displayed, inert, preserveText, transparent = false) {
    const result = [];
    function append(value) {
      if (typeof value === 'string' && typeof result.at(-1) === 'string') {
        result[result.length - 1] += value;
      } else result.push(value);
    }
    for (const node of nodes) {
      if (node.nodeType === 3) {
        append(node.textContent);
        continue;
      }
      if (node.nodeType !== 1 || shell.has(node.localName)) continue;
      const tag = node.localName;
      if (tag === 'link' && node.getAttribute('rel') === 'stylesheet') continue;
      if (tag === 'title' && node.namespaceURI !== 'http://www.w3.org/2000/svg') continue;
      if (node.hasAttribute('hidden') && node.hasAttribute('data-ki-ssr-unassigned')) continue;
      const nodeDisplayed = displayed && !hidden(node);
      const nodeInert = inert || node.hasAttribute('inert');
      if (tag === 'slot' && frame) {
        const name = node.getAttribute('name') ?? '';
        const assigned = frame.seen.has(name) ? undefined : frame.slots.get(name);
        frame.seen.add(name);
        for (const child of children(
          assigned?.length ? assigned : node.childNodes,
          assigned?.length ? frame.outer : frame,
          nodeDisplayed,
          nodeInert,
          preserveText,
          true,
        ))
          append(child);
        continue;
      }
      if (tag === 'slot-fb') {
        if (!node.hasAttribute('hidden')) {
          for (const child of children(
            node.childNodes,
            frame,
            nodeDisplayed,
            nodeInert,
            preserveText,
            true,
          ))
            append(child);
        }
        continue;
      }
      if (tag === 'template' && node.hasAttribute('shadowrootmode')) continue;
      const template = node.children.find(
        (child) => child.localName === 'template' && child.hasAttribute('shadowrootmode'),
      );
      const embedded = template?.content ?? node;
      const descendants = embedded.childNodes;
      const next = template ? slotsFor(node, template, frame) : frame;
      const text = preserveText || tag === 'textarea' || tag === 'pre';
      const closed = tag === 'details' && !node.hasAttribute('open');
      const nested = closed
        ? descendants.flatMap((child) =>
            children(
              [child],
              next,
              nodeDisplayed && child.localName === 'summary',
              nodeInert,
              text,
            ),
          )
        : children(descendants, next, nodeDisplayed, nodeInert, text);
      append([
        tag,
        nodeDisplayed,
        node.hasAttribute('hidden'),
        nodeInert,
        node.hasAttribute('inert'),
        nested,
      ]);
    }
    // Merge text across slot boundaries before collapsing rendered spacing.
    return preserveText || transparent
      ? result
      : result
          .map((item, index) => {
            if (typeof item !== 'string') return item;
            let text = item.replace(/\s+/gu, ' ');
            if (!inline.has(result[index - 1]?.[0])) text = text.trimStart();
            if (!inline.has(result[index + 1]?.[0])) text = text.trimEnd();
            return text;
          })
          .filter((item) => item !== '');
  }
  return children(root.childNodes, undefined, true, false, false);
}

export function treeDifference(expected, actual, path = '') {
  for (let index = 0; index < Math.max(expected.length, actual.length); index++) {
    const left = expected[index];
    const right = actual[index];
    const location = `${path}/${Array.isArray(left) ? left[0] : 'text'}[${index}]`;
    if (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.slice(0, 5).every((flag, offset) => flag === right[offset])
    ) {
      const nested = treeDifference(left[5], right[5], location);
      if (nested) return nested;
    } else if (left !== right) {
      const describe = (node) => JSON.stringify(Array.isArray(node) ? node.slice(0, 5) : node);
      return `${location}: DSD ${describe(left)}, received ${describe(right)}`;
    }
  }
  return undefined;
}
