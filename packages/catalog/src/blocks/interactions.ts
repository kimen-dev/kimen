import type { UiSpecNode } from '../validate.js';

const settings =
  ':is([data-ki-block-layout="settings-group"], [data-ki-block-layout="settings-groups"])';
const heading = '[data-ki-block-layout="settings-content"] > :is(h2,h3)';
const items = '[data-ki-block-layout="settings-item"] > ki-button';
const back = '[data-ki-block-layout="settings-back"] > ki-button';
const returnedFrom = new WeakMap<Element, string>();
const activations = new WeakMap<Element, Element>();

export function wireBlockInteractions(element: Element, node: UiSpecNode): void {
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
  if (
    node.id !== undefined &&
    ['settings-group', 'settings-groups'].includes(String(node.props?.['data-ki-block-layout']))
  ) {
    element.setAttribute('data-ki-block-id', node.id);
    element.addEventListener(
      'click',
      (event) => {
        const ElementClass = element.ownerDocument.defaultView?.Element;
        if (ElementClass === undefined || !(event.target instanceof ElementClass)) return;
        const control = event.target.closest(`${items}, ${back}`);
        if (control?.closest(settings) === element) activations.set(element, control);
      },
      { capture: true },
    );
  }
}

/** Captures a Settings route before replacement and finds its counterpart after attachment. */
export function settingsFocusAfterPaint(
  previous: Element,
  next: Element,
): (() => Element | undefined) | undefined {
  const doc = previous.ownerDocument;
  let active = doc.activeElement;
  while (active !== null && !previous.contains(active)) {
    active = active.shadowRoot?.activeElement ?? null;
  }
  const interaction = active?.closest(`${items}, ${back}`);
  const page =
    interaction?.closest(settings) ??
    (doc.activeElement === doc.body || doc.activeElement === null
      ? [...previous.querySelectorAll(settings)].find((element) => activations.has(element))
      : undefined);
  const control = interaction ?? (page === undefined ? undefined : activations.get(page));
  const id = page?.getAttribute('data-ki-block-id');
  if (id == null || page == null || control == null) return undefined;
  const fromList = page.getAttribute('data-ki-block-layout') === 'settings-groups';
  if (!(fromList ? control.matches(items) : control.matches(back))) return undefined;
  const key = fromList ? control.getAttribute('value') : returnedFrom.get(page);
  return () => {
    const targetPage = [...next.querySelectorAll(settings)].find(
      (candidate) => candidate.getAttribute('data-ki-block-id') === id,
    );
    if (!targetPage?.isConnected || targetPage === page) return undefined;
    const targetLayout = targetPage.getAttribute('data-ki-block-layout');
    if (fromList && targetLayout === 'settings-group') {
      const title = targetPage.querySelector(heading);
      if (title === null) return undefined;
      if (key != null) returnedFrom.set(targetPage, key);
      title.setAttribute('tabindex', '-1');
      return title;
    }
    if (!fromList && targetLayout === 'settings-groups') {
      const controls = [...targetPage.querySelectorAll(items)];
      return (
        controls.find((candidate) => candidate.getAttribute('value') === key) ??
        controls.find((candidate) => candidate.hasAttribute('current'))
      );
    }
    return undefined;
  };
}
