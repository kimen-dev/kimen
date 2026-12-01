import type { UiSpecNode } from '../validate.js';

const pages =
  ':is([data-ki-block-layout^="settings-group"], [data-ki-block-layout^="list-detail-"], [data-ki-block-layout="agent-workspace"])';
const heading =
  ':is([data-ki-block-layout="settings-content"], [data-ki-block-layout="record-detail"]) > :is(h2,h3)';
const items =
  ':is([data-ki-block-layout="settings-item"], [data-ki-block-layout="record-row"]) > ki-button';
const back =
  ':is([data-ki-block-layout="settings-back"], [data-ki-block-layout="record-back"]) > ki-button';
const prompt = 'ki-prompt-input';
const returnedFrom = new WeakMap<Element, string>();
const activations = new WeakMap<Element, Element>();

export function wireBlockInteractions(element: Element, node: UiSpecNode): void {
  const layout = node.props?.['data-ki-block-layout'];
  if (layout === 'welcome-content') {
    element.addEventListener('ki-select', (event) => {
      const suggestions = element.querySelector(':scope > ki-suggestions');
      if (event.defaultPrevented || event.target !== suggestions) return;
      const label: unknown = (event as CustomEvent<{ text?: unknown } | undefined>).detail?.text;
      const editor = element.querySelector<HTMLElement>(`:scope > ${prompt}`);
      if (editor !== null && typeof label === 'string') {
        Reflect.set(editor, 'value', label);
        editor.focus();
      }
    });
    const doc = element.ownerDocument;
    doc.defaultView?.requestAnimationFrame(() => {
      if (element.isConnected && (doc.activeElement === doc.body || doc.activeElement === null)) {
        element.querySelector<HTMLElement>(`:scope > ${prompt}`)?.focus();
      }
    });
  }
  if (layout === 'chat-welcome') {
    element.addEventListener('ki-new-conversation', (event) => {
      if (event.target !== element.querySelector('ki-conversation-list')) return;
      const editor = element.querySelector<HTMLElement>(
        `[data-ki-block-layout="welcome-content"] > ${prompt}`,
      );
      if (editor !== null) {
        Reflect.set(editor, 'value', '');
        editor.focus();
      }
    });
  }
  if (layout === 'agent-workspace') {
    element.addEventListener('ki-open', (event) => {
      const artifact = element.querySelector(':scope > [data-ki-block-layout="body"] ki-artifact');
      if (event.target !== artifact) return;
      const dialog = element.querySelector(':scope > [data-ki-block-layout="body"] > ki-dialog');
      const show: unknown = dialog === null ? undefined : Reflect.get(dialog, 'show');
      if (typeof show === 'function') Reflect.apply(show, dialog, []);
    });
  }
  if (node.component === 'ki-confirmation') {
    element.addEventListener('ki-deny', (event) => {
      if (event.target !== element) return;
      const dialog = element.parentElement;
      if (
        dialog?.localName !== 'ki-dialog' ||
        dialog.parentElement?.getAttribute('data-ki-block-layout') !== 'danger-zone'
      )
        return;
      const close: unknown = Reflect.get(dialog, 'close');
      if (typeof close !== 'function') return;
      // The confirmation records the denial before emitting. Re-arm it for
      // the next opening after closing this dialog through its public API.
      Reflect.apply(close, dialog, []);
      element.setAttribute('state', 'denied');
      element.setAttribute('state', 'pending');
    });
    return;
  }
  if (node.id !== undefined && element.matches(pages)) {
    element.setAttribute('data-ki-block-id', node.id);
    element.addEventListener(
      'click',
      (event) => {
        const ElementClass = element.ownerDocument.defaultView?.Element;
        if (ElementClass === undefined || !(event.target instanceof ElementClass)) return;
        const control = event.target.closest(`${items}, ${back}`);
        if (control?.closest(pages) === element) activations.set(element, control);
      },
      { capture: true },
    );
  }
}

/** Captures the active block control before replacement and finds its counterpart after attachment. */
export function blockFocusAfterPaint(
  previous: Element,
  next: Element,
): (() => Element | undefined) | undefined {
  const doc = previous.ownerDocument;
  let active = doc.activeElement;
  while (active !== null && !previous.contains(active)) {
    active = active.shadowRoot?.activeElement ?? null;
  }
  const interaction = active?.closest(`${items}, ${back}, ${prompt}`);
  const page =
    interaction?.closest(pages) ??
    (doc.activeElement === doc.body || doc.activeElement === null
      ? [...previous.querySelectorAll(pages)].find((element) => activations.has(element))
      : undefined);
  const control = interaction ?? (page === undefined ? undefined : activations.get(page));
  const id = page?.getAttribute('data-ki-block-id');
  if (id == null || page == null || control == null) return undefined;
  const fromDestination = control.matches(items);
  const fromPrompt = control.matches(prompt);
  if (!fromDestination && !fromPrompt && !control.matches(back)) return undefined;
  const oldSplit = page.querySelector(':scope > [data-ki-block-layout="body"] > ki-split-panel');
  const currentPosition = oldSplit?.getAttribute('position');
  const key = fromDestination ? control.getAttribute('value') : returnedFrom.get(page);
  return () => {
    const targetPage = [...next.querySelectorAll(pages)].find(
      (candidate) => candidate.getAttribute('data-ki-block-id') === id,
    );
    if (!targetPage?.isConnected || targetPage === page) return undefined;
    const targetLayout = targetPage.getAttribute('data-ki-block-layout');
    if (currentPosition != null) {
      targetPage
        .querySelector(':scope > [data-ki-block-layout="body"] > ki-split-panel')
        ?.setAttribute('position', currentPosition);
    }
    if (fromPrompt && targetLayout === 'agent-workspace')
      return targetPage.querySelector(prompt) ?? undefined;
    if (
      fromDestination &&
      (targetLayout === 'settings-group' || targetLayout === 'list-detail-record')
    ) {
      const title = targetPage.querySelector(heading);
      if (title === null) return undefined;
      if (key != null) returnedFrom.set(targetPage, key);
      title.setAttribute('tabindex', '-1');
      return title;
    }
    if (
      !fromDestination &&
      (targetLayout === 'settings-groups' || targetLayout === 'list-detail-list')
    ) {
      const controls = [...targetPage.querySelectorAll(items)];
      return (
        controls.find((candidate) => candidate.getAttribute('value') === key) ??
        controls.find((candidate) => candidate.hasAttribute('current'))
      );
    }
    return undefined;
  };
}
