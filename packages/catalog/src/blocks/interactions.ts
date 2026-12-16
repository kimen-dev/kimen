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
const body = ':scope > [data-ki-block-layout="body"]';
const split = `${body} > ki-split-panel`;
const filterBar = `${body} > ki-filter-bar`;
const workspace = '[data-ki-block-layout="agent-workspace"]';
const listDetail = '[data-ki-block-layout^="list-detail-"]';
const returnedFrom = new WeakMap<Element, string>();
const activations = new WeakMap<Element, Element>();
const resized = new WeakMap<Element, number>();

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
        const drawer = event
          .composedPath()
          .find((target) => target instanceof Element && target.localName === 'ki-drawer');
        const close: unknown = drawer === undefined ? undefined : Reflect.get(drawer, 'close');
        if (typeof close === 'function') {
          void Promise.resolve(Reflect.apply(close, drawer, [])).then(() => {
            editor.focus();
          });
        } else {
          editor.focus();
        }
      }
    });
  }
  if (layout === 'create-record') {
    // The sticky action bar is outside the form. Route implicit activation
    // through its primary button so both paths collect and validate the same fields.
    element.addEventListener(
      'keydown',
      (event) => {
        if (
          !(event instanceof KeyboardEvent) ||
          event.key !== 'Enter' ||
          event.defaultPrevented ||
          event.isComposing ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          !(event.target instanceof Element) ||
          !event.target.matches('ki-form ki-input') ||
          event.target.closest('[data-ki-block-layout="create-record"]') !== element
        )
          return;
        const create = element.querySelector(
          `${body} > [data-ki-block-layout="form-actions"] > ki-button[variant="primary"]`,
        );
        const button =
          create?.shadowRoot?.querySelector<HTMLButtonElement>('button:not(:disabled)');
        if (button === null || button === undefined) return;
        event.preventDefault();
        if (!event.repeat) button.click();
      },
      { capture: true },
    );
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
  if (node.component === 'ki-split-panel') {
    element.addEventListener('ki-resize', (event) => {
      if (event.target !== element) return;
      const position: unknown = (event as CustomEvent<{ position?: unknown } | undefined>).detail
        ?.position;
      if (typeof position === 'number' && Number.isFinite(position)) resized.set(element, position);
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

function currentBlock(next: Element, previous: Element): Element | undefined {
  const id = previous.getAttribute('data-ki-block-id');
  return [...next.querySelectorAll(pages)].find(
    (candidate) =>
      candidate !== previous && id !== null && candidate.getAttribute('data-ki-block-id') === id,
  );
}

function searchInput(filter: Element): HTMLInputElement | undefined {
  return (
    filter.shadowRoot?.querySelector('ki-input')?.shadowRoot?.querySelector('input') ?? undefined
  );
}

function artifactButton(artifact: Element | null, action: string): HTMLButtonElement | undefined {
  const buttons = artifact?.shadowRoot?.querySelectorAll('ki-icon-button');
  const control =
    buttons &&
    [...buttons].find((button) => button.getAttribute('data-artifact-action') === action);
  return (
    control?.shadowRoot?.querySelector<HTMLButtonElement>('button:not(:disabled)') ?? undefined
  );
}

function restoreSheet(sheet: Element, page: Element, action: string | null | undefined): void {
  sheet.setAttribute('open', '');
  const restoreOpener = (event: Event) => {
    if (event.target !== sheet || sheet.hasAttribute('open')) return;
    sheet.removeEventListener('ki-close', restoreOpener);
    const compact = page.querySelector<HTMLElement>('ki-button[command="show-modal"]');
    if (compact?.getClientRects().length) compact.focus();
    else artifactButton(page.querySelector(`${body} ki-artifact`), 'open')?.focus();
  };
  sheet.addEventListener('ki-close', restoreOpener);
  if (action == null) return;

  const doc = sheet.ownerDocument;
  let frames = 12;
  let frame = 0;
  let focused: HTMLButtonElement | undefined;
  const stop = () => {
    doc.defaultView?.cancelAnimationFrame(frame);
    doc.removeEventListener('keydown', stop, true);
    doc.removeEventListener('pointerdown', stop, true);
  };
  const focus = () => {
    if (!sheet.isConnected || !sheet.hasAttribute('open')) {
      stop();
      return;
    }
    if (sheet.shadowRoot?.querySelector('dialog:modal') != null) {
      const artifact = sheet.querySelector('ki-artifact');
      const target =
        artifactButton(artifact, action) ??
        (action === 'next' ? artifactButton(artifact, 'previous') : undefined) ??
        (action === 'previous' ? artifactButton(artifact, 'next') : undefined);
      if (target !== undefined) {
        // Opening the modal and rendering its slotted controls can each
        // change focus. Verify the handoff on the next frame before releasing it.
        if (focused === target && (target.getRootNode() as ShadowRoot).activeElement === target) {
          stop();
          return;
        }
        target.focus();
        focused = target;
      }
    }
    frames -= 1;
    if (frames > 0) frame = doc.defaultView?.requestAnimationFrame(focus) ?? 0;
    else stop();
  };
  doc.addEventListener('keydown', stop, true);
  doc.addEventListener('pointerdown', stop, true);
  frame = doc.defaultView?.requestAnimationFrame(focus) ?? 0;
}

/** Carry local layout and disclosure state to a replacement with the same block id. */
export function blockStateAfterPaint(previous: Element, next: Element): () => void {
  const states = [...previous.querySelectorAll(`${listDetail}, ${workspace}`)].map((page) => {
    const kind = page.matches(workspace) ? workspace : listDetail;
    const panel = page.querySelector(split);
    const position = panel === null ? undefined : resized.get(panel);
    const sheet = kind === workspace ? page.querySelector(`${body} > ki-dialog[open]`) : null;
    const action = sheet
      ?.querySelector('ki-artifact')
      ?.shadowRoot?.querySelector('[data-artifact-action]:focus-within')
      ?.getAttribute('data-artifact-action');
    return { page, kind, position, sheet, action };
  });
  return () => {
    for (const { page, kind, position, sheet, action } of states) {
      if (position === undefined && sheet === null) continue;
      const replacement = currentBlock(next, page);
      if (!replacement?.matches(kind)) continue;
      if (position !== undefined) {
        const panel = replacement.querySelector(split);
        if (panel !== null) {
          panel.setAttribute('position', String(position));
          resized.set(panel, position);
        }
      }
      if (sheet !== null) {
        const dialog = replacement.querySelector(`${body} > ki-dialog`);
        if (dialog !== null) restoreSheet(dialog, replacement, action);
      }
    }
  };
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
  const interaction = active?.closest(`${items}, ${back}, ${prompt}, ki-filter-bar`);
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
  const input =
    active === control && control.matches('ki-filter-bar') ? searchInput(control) : undefined;
  const search = input?.matches(':focus')
    ? {
        value: input.value,
        start: input.selectionStart,
        end: input.selectionEnd,
        direction: input.selectionDirection ?? undefined,
      }
    : undefined;
  if (!fromDestination && !fromPrompt && !control.matches(back) && search === undefined)
    return undefined;
  const key = fromDestination ? control.getAttribute('value') : returnedFrom.get(page);
  return () => {
    const targetPage = currentBlock(next, page);
    if (!targetPage?.isConnected) return undefined;
    const targetLayout = targetPage.getAttribute('data-ki-block-layout');
    if (search !== undefined && targetPage.matches(listDetail)) {
      const filter = targetPage.querySelector(filterBar);
      if (filter === null) return undefined;
      const target = searchInput(filter);
      if (target === undefined) return undefined;
      if (target.value !== search.value) {
        // A response for an older keystroke must not overwrite newer typing.
        const value: unknown = Reflect.get(filter, 'value');
        if (value !== null && typeof value === 'object') {
          Reflect.set(filter, 'value', { ...value, search: search.value });
        }
        // Keep the input's own controlled value in step before restoring the caret.
        const field = filter.shadowRoot?.querySelector('ki-input');
        if (field != null) Reflect.set(field, 'value', search.value);
        target.value = search.value;
      }
      target.setSelectionRange(search.start, search.end, search.direction);
      return target;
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
