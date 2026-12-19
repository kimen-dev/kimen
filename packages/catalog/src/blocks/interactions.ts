import type { UiSpecNode } from '../validate.js';
import {
  blockPage,
  isBlockRefresh,
  rememberBlockNode,
  replacementBlock,
  replacementControl,
  textEditor,
} from './updates.js';

const pages =
  ':is([data-ki-block-layout^="settings-group"], [data-ki-block-layout^="list-detail-"])';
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
  rememberBlockNode(element, node);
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
      if (
        element.isConnected &&
        !isBlockRefresh(element) &&
        (doc.activeElement === doc.body || doc.activeElement === null)
      ) {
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
    element.addEventListener(
      'click',
      (event) => {
        if (
          !(event.target instanceof Element) ||
          !event.target.closest('ki-artifact > ki-button[slot="after-download"]')
        )
          return;
        if (!element.isConnected || event.target.closest(workspace) !== element) return;
        element.setAttribute('data-artifact-dismissed', '');
        const dialog = element.querySelector(`${body} > ki-dialog[open]`);
        const close: unknown = dialog === null ? undefined : Reflect.get(dialog, 'close');
        const focusPrompt = () => element.querySelector<HTMLElement>(prompt)?.focus();
        if (typeof close === 'function')
          void Promise.resolve(Reflect.apply(close, dialog, [])).then(focusPrompt);
        else focusPrompt();
      },
      { capture: true },
    );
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
    else page.querySelector<HTMLElement>(prompt)?.focus();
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
    const sheet =
      kind === workspace && !page.hasAttribute('data-artifact-dismissed')
        ? page.querySelector(`${body} > ki-dialog[open]`)
        : null;
    const action = sheet
      ?.querySelector('ki-artifact')
      ?.shadowRoot?.querySelector('[data-artifact-action]:focus-within')
      ?.getAttribute('data-artifact-action');
    return { page, kind, panel, position, sheet, action };
  });
  return () => {
    for (const { page, kind, panel, position, sheet, action } of states) {
      if (position === undefined && sheet === null) continue;
      const replacement = replacementBlock(next, page);
      if (!replacement?.matches(kind)) continue;
      if (position !== undefined) {
        const nextPanel = replacement.querySelector(split);
        if (nextPanel !== null && nextPanel !== panel) {
          nextPanel.setAttribute('position', String(position));
          resized.set(nextPanel, position);
        }
      }
      if (sheet !== null) {
        const dialog = replacement.querySelector(`${body} > ki-dialog`);
        if (dialog !== null && dialog !== sheet) restoreSheet(dialog, replacement, action);
      }
    }
  };
}

function keyedFocus(active: Element, next: Element): (() => Element | undefined) | undefined {
  const page = blockPage(active);
  if (page === undefined) return undefined;
  const inner = active.shadowRoot?.activeElement;
  const editor = textEditor(active);
  const selection =
    editor === undefined
      ? undefined
      : {
          value: editor.value,
          start: editor.selectionStart,
          end: editor.selectionEnd,
          direction: editor.selectionDirection ?? undefined,
          editing: inner === editor,
        };
  const id = inner?.getAttribute('id') ?? inner?.closest('ki-menu')?.getAttribute('anchor');
  const artifactAction = inner?.getAttribute('data-artifact-action');
  if (artifactAction != null && active.closest('ki-dialog') !== null) return undefined;
  return () => {
    const replacement = replacementBlock(next, page);
    if (replacement === undefined) return undefined;
    const target = replacementControl(replacement, active);
    if (!target?.isConnected || target === active) return undefined;
    if (artifactAction != null) {
      return (
        artifactButton(target, artifactAction) ??
        (artifactAction === 'next' ? artifactButton(target, 'previous') : undefined) ??
        (artifactAction === 'previous' ? artifactButton(target, 'next') : undefined)
      );
    }
    if (selection?.editing) {
      const field = textEditor(target);
      if (field?.value === selection.value && selection.start !== null) {
        field.setSelectionRange(selection.start, selection.end, selection.direction);
      }
      return field;
    }
    if (id) {
      const control = target.shadowRoot?.getElementById(id);
      return control?.localName === 'ki-chip'
        ? (control.shadowRoot?.querySelector('button') ?? undefined)
        : (control ?? undefined);
    }
    if (inner !== null && inner !== undefined) {
      const part = inner.getAttribute('part');
      return [...(target.shadowRoot?.querySelectorAll(inner.localName) ?? [])].find(
        (candidate) => candidate.getAttribute('part') === part && !candidate.matches(':disabled'),
      );
    }
    return target;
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
  const fallback = active === null ? undefined : keyedFocus(active, next);
  const interaction = active?.closest(`${items}, ${back}, ki-filter-bar`);
  const page =
    interaction?.closest(pages) ??
    (doc.activeElement === doc.body || doc.activeElement === null
      ? [...previous.querySelectorAll(pages)].find((element) => activations.has(element))
      : undefined);
  const control = interaction ?? (page === undefined ? undefined : activations.get(page));
  const id = page?.getAttribute('data-ki-block-id');
  if (id == null || page == null || control == null) return fallback;
  const fromDestination = control.matches(items);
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
  if (!fromDestination && !control.matches(back) && search === undefined) return fallback;
  const key = fromDestination ? control.getAttribute('value') : returnedFrom.get(page);
  return () => {
    const targetPage = replacementBlock(next, page);
    if (!targetPage?.isConnected || targetPage === page) return fallback?.();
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
    if (
      fromDestination &&
      (targetLayout === 'settings-group' || targetLayout === 'list-detail-record')
    ) {
      const title = targetPage.querySelector(heading);
      if (title === null) return undefined;
      if (key != null) returnedFrom.set(targetPage, key);
      title.setAttribute('tabindex', '-1');
      // A replacement split has fresh scroll containers. Keep the opened row
      // in its own viewport while handing focus to the detail heading.
      if (targetPage.matches(listDetail)) {
        const pane = targetPage.querySelector(split)?.shadowRoot?.querySelector('[part="start"]');
        const row = targetPage.querySelector(
          '[data-ki-block-layout="record-row"] ki-button[current]',
        );
        if (pane instanceof HTMLElement && row?.getClientRects().length) {
          const bounds = pane.getBoundingClientRect();
          const record = row.getBoundingClientRect();
          pane.scrollTop +=
            Math.max(0, record.bottom - bounds.bottom) + Math.min(0, record.top - bounds.top);
        }
      }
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
    return fallback?.();
  };
}
