import type { UiSpecNode } from '../validate.js';

const layout = 'data-ki-block-layout';
const pageLayouts = new Set([
  'states',
  'settings-group',
  'settings-groups',
  'pricing',
  'dashboard',
  'report',
  'agent-workspace',
  'chat-welcome',
  'create-record',
  'list-detail-list',
  'list-detail-record',
  'onboarding',
]);
const editors = 'ki-input, ki-textarea, ki-prompt-input';
const choiceFields = 'ki-select, ki-radio-group, ki-combobox';
const draftFields = `${editors}, ${choiceFields}, ki-switch`;
const liveRegion = '[role="status"], [role="alert"], [aria-live]:not([aria-live="off"])';
const built = new WeakMap<Element, UiSpecNode>();
const refreshed = new WeakSet<Element>();
const submitted = new WeakMap<Element, Set<string | boolean>>();
const carried = new WeakSet<Element>();

export function rememberBlockNode(element: Element, node: UiSpecNode): void {
  built.set(element, node);
}

function pageKind(element: Element): string | undefined {
  const name = built.get(element)?.props?.[layout];
  if (typeof name !== 'string' || !pageLayouts.has(name)) return undefined;
  if (name.startsWith('list-detail-')) return 'list-detail';
  if (name.startsWith('settings-group')) return 'settings';
  return name;
}

export function blockPage(element: Element): Element | undefined {
  for (
    let candidate: Element | null = element;
    candidate !== null;
    candidate = candidate.parentElement
  ) {
    if (pageKind(candidate) !== undefined) return candidate;
  }
  return undefined;
}

function treeElements(root: Element, selector: string): Element[] {
  return [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)];
}

function samePage(a: Element, b: Element): boolean {
  const id = built.get(a)?.id;
  return id !== undefined && id === built.get(b)?.id && pageKind(a) === pageKind(b);
}

export function replacementBlock(root: Element, page: Element): Element | undefined {
  return treeElements(root, '[data-ki-block-layout]').find(
    (candidate) => pageKind(candidate) !== undefined && samePage(page, candidate),
  );
}

export function isBlockRefresh(element: Element): boolean {
  const page = blockPage(element);
  return page !== undefined && refreshed.has(page);
}

export function replacementControl(page: Element, control: Element): Element | undefined {
  const source = built.get(control);
  if (source === undefined || (source.id === undefined && typeof source.action !== 'string')) {
    return undefined;
  }
  const matches = [...page.getElementsByTagName(control.localName)].filter((candidate) => {
    const target = built.get(candidate);
    return (
      target !== undefined &&
      blockPage(candidate) === page &&
      (source.id !== undefined
        ? target.id === source.id
        : source.action === target.action && source.props?.['value'] === target.props?.['value'])
    );
  });
  return matches.length === 1 ? matches[0] : undefined;
}

export function textEditor(control: Element): HTMLInputElement | HTMLTextAreaElement | undefined {
  if (!control.matches(editors)) return undefined;
  return (
    control.shadowRoot?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      'textarea, input:not([type="file"])',
    ) ?? undefined
  );
}

/** Record what actually went to the host before a synchronous response can arrive. */
export function noteBlockCollection(
  collect: UiSpecNode['collect'],
  fieldOf: (id: string) => Element | undefined,
  data: Readonly<Record<string, unknown>>,
): void {
  for (const [key, id] of Object.entries(collect ?? {})) {
    const field = fieldOf(id);
    const value = data[key];
    if (
      (typeof value === 'string' || typeof value === 'boolean') &&
      field?.matches(draftFields) &&
      blockPage(field) !== undefined
    ) {
      const pending = submitted.get(field) ?? new Set<string | boolean>();
      pending.add(value);
      submitted.set(field, pending);
    }
  }
}

export function hasCarriedDraft(element: Element): boolean {
  return carried.has(element);
}

function draftValue(field: Element, target: Element): string | string[] | boolean | undefined {
  if (field.matches('ki-switch')) {
    const checked: unknown = Reflect.get(field, 'checked');
    return typeof checked === 'boolean' ? checked : undefined;
  }
  const value: unknown = textEditor(field)?.value ?? Reflect.get(field, 'value');
  if (field.matches(editors)) return typeof value === 'string' ? value : undefined;
  // A local choice stays valid only while the host still offers that option.
  const allowed = new Set([...target.children].map((option) => option.getAttribute('value')));
  if (typeof value === 'string') return value === '' || allowed.has(value) ? value : undefined;
  if (Array.isArray(value)) {
    const choices: unknown[] = value;
    if (
      choices.every((choice): choice is string => typeof choice === 'string' && allowed.has(choice))
    )
      return choices;
  }
  return undefined;
}

/** Restore drafts before attaching the new editors, without an input or action event. */
function carryBlockDrafts(previous: Element, next: Element): void {
  const pages = treeElements(previous, '[data-ki-block-layout]').filter(
    (element) => pageKind(element) !== undefined && built.get(element)?.id !== undefined,
  );
  for (const page of pages) {
    const replacement = replacementBlock(next, page);
    if (replacement === undefined) continue;
    refreshed.add(replacement);
    for (const field of page.querySelectorAll(draftFields)) {
      if (blockPage(field) !== page) continue;
      const target = replacementControl(replacement, field);
      if (target === undefined) continue;
      const value = draftValue(field, target);
      if (value === undefined) continue;
      const prop = field.matches('ki-switch') ? 'checked' : 'value';
      const prior = built.get(field)?.props?.[prop];
      const authored = built.get(target)?.props?.[prop];
      const pending = submitted.get(field);
      // A repeated host value or an echo of the action acknowledges older
      // data. A different authored value replaces the local draft.
      const acknowledged =
        (typeof authored === 'string' || typeof authored === 'boolean') &&
        pending?.delete(authored) === true;
      if (authored !== undefined && authored !== prior && !acknowledged) continue;
      if (pending !== undefined && pending.size !== 0) submitted.set(target, pending);
      const encoded = Array.isArray(value) ? JSON.stringify(value) : value;
      const defaultValue = typeof value === 'boolean' ? false : Array.isArray(value) ? '[]' : '';
      if (
        (acknowledged || encoded !== (prior ?? defaultValue)) &&
        encoded !== (authored ?? defaultValue)
      ) {
        Reflect.set(target, prop, value);
        carried.add(target);
      }
    }
  }
}

function retainable(previous: Element, next: Element, to: UiSpecNode): boolean {
  const from = built.get(previous);
  return (
    from !== undefined &&
    from.id === to.id &&
    from.component === to.component &&
    from.props?.[layout] === to.props?.[layout] &&
    previous.getAttribute('slot') === next.getAttribute('slot') &&
    from.action === undefined &&
    to.action === undefined &&
    (!from.component.includes('-') || from.component === 'ki-card')
  );
}

function syncAttributes(previous: Element, next: Element): void {
  const authored = Object.keys(built.get(previous)?.props ?? {});
  for (const name of [...authored, 'id', 'style']) {
    if (!next.hasAttribute(name)) previous.removeAttribute(name);
  }
  for (const { name, value } of next.attributes) {
    if (previous.getAttribute(name) !== value) previous.setAttribute(name, value);
  }
}

/**
 * Retain a same-ID block's live region and just the ancestors it needs
 * to stay connected. Interactive siblings come from the newly guarded
 * tree, with their new bindings, values and action channel.
 */
function retainBlockStatus(previous: Element, next: Element): ReadonlyMap<Node, Node> {
  const retained = new Map<Node, Node>();
  function visit(mounted: Element, incoming: Element, inBlock: boolean): boolean {
    const node = built.get(incoming);
    if (node === undefined || !retainable(mounted, incoming, node)) return false;
    const within = pageKind(incoming) === undefined ? inBlock : samePage(mounted, incoming);
    const before = mounted.firstChild;
    const after = incoming.firstChild;
    if (
      within &&
      node.id !== undefined &&
      mounted.matches(liveRegion) &&
      incoming.matches(liveRegion) &&
      before?.nodeType === 3 &&
      after?.nodeType === 3 &&
      before.nextSibling === null &&
      after.nextSibling === null
    ) {
      if (before.nodeValue !== after.nodeValue) before.nodeValue = after.nodeValue;
      retained.set(after, before);
    } else {
      if (incoming.querySelector(liveRegion) === null) return false;
      const oldChildren = [...mounted.children];
      const newChildren = [...incoming.childNodes];
      let last = -1;
      for (const [index, child] of [...incoming.children].entries()) {
        const id = built.get(child)?.id;
        const oldIndex =
          id === undefined
            ? index
            : oldChildren.findIndex((element) => built.get(element)?.id === id);
        const old = oldChildren[oldIndex];
        if (old !== undefined && oldIndex > last && visit(old, child, within)) last = oldIndex;
      }
      const kept = new Set(
        newChildren.flatMap((child) => {
          const match = retained.get(child);
          return match === undefined ? [] : [match];
        }),
      );
      if (kept.size === 0) return false;
      for (const child of [...mounted.childNodes]) {
        if (!kept.has(child)) mounted.removeChild(child);
      }
      let anchor = mounted.firstChild;
      for (const child of newChildren) {
        const match = retained.get(child);
        if (match === undefined) mounted.insertBefore(child, anchor);
        else anchor = match.nextSibling;
      }
    }
    syncAttributes(mounted, incoming);
    rememberBlockNode(mounted, node);
    retained.set(incoming, mounted);
    return true;
  }
  visit(previous, next, false);
  return retained;
}

/** Both full paints and live replacements commit through the same block update. */
export function updateBlockTree(previous: Element, next: Element): ReadonlyMap<Node, Node> {
  carryBlockDrafts(previous, next);
  return retainBlockStatus(previous, next);
}
