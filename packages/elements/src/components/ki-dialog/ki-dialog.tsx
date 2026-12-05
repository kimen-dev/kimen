import '../../../icons/x.js';
import {
  Build,
  Component,
  Element,
  Event,
  h,
  Listen,
  Method,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import {
  connectDialogInvokers,
  type DialogCommandEvent,
  hasDialogAncestor,
  isDialogCommand,
} from '../../utils/dialog-invoker';
import {
  isWithinOverlay,
  overlayModalForPath,
  registerOverlayModal,
  topOverlayModal,
} from '../../utils/overlay-dismissal';
import { activeElementThroughShadow, focusThroughShadow } from '../../utils/shadow-focus';
import { isOutsideRect } from './ki-dialog.backdrop';
import {
  isNativePlayer,
  resolveDialogFocusTarget,
  resolveEntryFocusTarget,
  resolveFocusableTargets,
} from './ki-dialog.focus';
import { COMPACT_VIEWPORT, usesFullscreen } from './ki-dialog.fullscreen';
import { DialogPresentationQueue } from './ki-dialog.render-queue';

// Optional composition: direct consumers can register the Kimen button
// separately. A native action covers single-element imports.
const CONFIRM_BUTTON_TAG = ['ki', 'button'].join('-');
const modalPresentations = new WeakMap<Document, DialogPresentationQueue>();

/** Close reason reported by `ki-close`. */
export type KiDialogCloseReason = 'method' | 'escape' | 'backdrop' | 'command';

/** Event payload for `ki-close`. */
export interface KiDialogCloseDetail {
  /** Dismissal path: programmatic, Escape, opt-in backdrop, or an invoker command. The fullscreen close button uses `method`. */
  reason: KiDialogCloseReason;
  /** ID supplied by the dialog for this opening. Optional for authored legacy events. */
  openingId?: number;
}

/** Event payload for `ki-open`. */
export interface KiDialogOpenDetail {
  /** Identifies this opening of the dialog instance. Compare with the ID on `ki-close`. */
  openingId: number;
}

interface Opening {
  id: number;
  invoker: HTMLElement | undefined;
}

interface PresentationAttempt {
  invoker: Opening['invoker'];
  opening?: Opening;
}

interface Dismissal {
  opening: Opening;
  reason: KiDialogCloseReason;
  reported: boolean;
}

interface EventEmitter<T> {
  emit(detail: T): CustomEvent<T>;
}

/**
 * A modal dialog for an interrupting decision or a focused task.
 *
 * @whenToUse destructive confirmations, blocking choices, and brief
 * critical input that must be resolved before returning to the page. Always
 * provide a `heading`, place actions in the `footer` slot, wire each
 * dismissal to `close()` or a close command, and in destructive confirmations put `autofocus` on
 * the least destructive action. Use `fullscreen="compact"` for longer tasks
 * that need the whole window on compact screens.
 * @whenNotToUse non-blocking feedback (`ki-alert`, `ki-toast`),
 * supplementary hints (`ki-tooltip`), multi-step flows that need their own
 * page, menus, or pickers.
 *
 * @slot - Dialog body content.
 * @slot footer - Dialog actions. Dismiss using an invoker command or `close()`.
 * @part dialog - Internal native dialog surface.
 * @part header - Fullscreen bar with the title and its controls.
 * @part heading - Visible h2 title, rendered only when `heading` is non-empty.
 * @part body - Scrollable body region.
 * @part footer - Action row, collapsed when empty.
 */
@Component({
  tag: 'ki-dialog',
  styleUrl: 'ki-dialog.css',
  shadow: true,
})
export class KiDialog {
  @Element() private readonly host!: HTMLElement;

  /**
   * Reflected live modal state. Add it or call `show()` to open; remove it or
   * call `close()` to close. When open, the native dialog enters the top layer
   * and the page behind is inert.
   * When to use: bind application state to the dialog's modal lifecycle.
   * When NOT to use: do not set the internal native `<dialog open>` attribute;
   * the host attribute is the only public source of truth.
   *
   * @default false
   */
  @Prop({ reflect: true, mutable: true }) open = false;

  /**
   * Visible dialog title and accessible-name source. Always provide a heading;
   * an empty value intentionally leaves the native dialog unnamed.
   * When to use: name the interrupting decision, for example "Delete
   * account?". When NOT to use: do not omit it for production dialogs; APG
   * modal dialogs require an accessible name.
   */
  @Prop({ reflect: true }) heading!: string;

  /**
   * Short visible text that gives assistive technology additional context.
   * Use a brief sentence that complements the heading. Blank values clear it.
   */
  @Prop({ reflect: true }) description?: string;

  /**
   * Opts into backdrop light-dismiss. Omit this attribute for critical
   * confirmations.
   * When to use: low-risk dialogs where an outside click may safely dismiss.
   * When NOT to use: destructive confirmations or decisions that should not be
   * lost to a stray click; omit the attribute entirely rather than setting it
   * to `"false"`.
   *
   * @default false
   */
  @Prop({ reflect: true, mutable: true, attribute: 'close-on-backdrop' }) closeOnBackdrop = false;

  /**
   * Layout for the native modal. Use `compact` to fill windows narrower than
   * 600 CSS pixels, or `always` to fill any window. Use `never` for a centered
   * dialog at every width.
   *
   * @default 'never'
   */
  @Prop({ reflect: true }) fullscreen: 'never' | 'compact' | 'always' = 'never';

  /**
   * Label for the optional confirmation button. Use an action verb such as
   * "Save". The button is in the fullscreen header or the centered footer.
   */
  @Prop({ reflect: true, attribute: 'confirm-label' }) confirmLabel?: string;

  /**
   * Accessible name for the fullscreen close button. Localize it or describe
   * the effect of dismissing, for example "Discard and close".
   *
   * @default 'Close'
   */
  @Prop({ reflect: true, attribute: 'close-label' }) closeLabel = 'Close';

  /**
   * Announces the opening ID when the dialog becomes modal. Keep the ID of
   * the active decision to correlate a later `ki-close` with that decision.
   */
  @Event({ eventName: 'ki-open', bubbles: true, composed: true, cancelable: false })
  private readonly kiOpen!: EventEmitter<KiDialogOpenDetail>;

  /**
   * Call `preventDefault()` to veto fullscreen Escape or the header close
   * button, which report `escape` and `method` respectively. On every other
   * path (centered Escape, backdrop, invoker commands, `close()` or clearing
   * `open`) the event reports after close and any applicable focus restoration.
   * A veto has no effect there, and the event can fire without a gesture.
   * Compare its opening ID with the one from `ki-open` before updating the
   * active decision.
   */
  @Event({ eventName: 'ki-close', bubbles: true, composed: true, cancelable: true })
  private readonly kiClose!: EventEmitter<KiDialogCloseDetail>;

  /**
   * The user activated the confirmation button. Handle validation, submission
   * and dismissal in the application.
   */
  @Event({ eventName: 'ki-confirm', bubbles: true, composed: true, cancelable: false })
  private readonly kiConfirm!: EventEmitter<void>;

  @State() private footerHasContent = false;
  @State() private compactViewport = false;

  private compactMedia: MediaQueryList | undefined;
  private lastOpeningId = 0;
  private opening: Opening | undefined;
  private presentationAttempt: PresentationAttempt | undefined;
  private writingOpen = false;
  private reportingClose: Opening | undefined;
  private readonly dismissals: Dismissal[] = [];
  private requestingCommandClose = false;
  private dialog: HTMLDialogElement | undefined;
  private releaseModal: (() => void) | undefined;
  private body: HTMLDivElement | undefined;
  private footer: HTMLDivElement | undefined;
  private bodyObserver?: ResizeObserver;
  private armedFocusGuard: HTMLElement | undefined;
  private backdropOpening: Opening | undefined;
  private mediaNeighbor: HTMLSpanElement | undefined;
  private renderingInputs = '';
  private renderedInputs = '';
  private deferredOpen:
    | { until: 'render' | Dismissal; commit: () => void; cancel: () => void }
    | undefined;
  private disconnectInvokers: (() => void) | undefined;

  @Watch('open')
  protected handleOpenChange(): void {
    if (this.writingOpen) return;
    if (this.open) {
      void this.enqueueOpen();
    } else {
      void this.enqueueClose('method');
    }
  }

  @Watch('fullscreen')
  protected watchFullscreen(): void {
    if (this.fullscreen !== 'compact' || !this.host.isConnected) {
      this.stopWatchingCompactViewport();
      return;
    }

    if (!this.compactMedia) {
      this.compactMedia = this.host.ownerDocument.defaultView?.matchMedia(COMPACT_VIEWPORT);
      this.compactMedia?.addEventListener('change', this.updateCompactViewport);
    }
    this.updateCompactViewport();
  }

  private readonly updateCompactViewport = (): void => {
    this.compactViewport = this.compactMedia?.matches ?? false;
  };

  private stopWatchingCompactViewport(): void {
    this.compactMedia?.removeEventListener('change', this.updateCompactViewport);
    this.compactMedia = undefined;
  }

  connectedCallback(): void {
    if (!Build.isBrowser) {
      this.footerHasContent = Array.from(this.host.children).some(
        (child) => child.getAttribute('slot') === 'footer',
      );
      return;
    }
    this.disconnectInvokers = connectDialogInvokers(this.host);
    this.watchFullscreen();
    // Back in the document after a move or a removal: disconnectedCallback
    // released the document listener, and the dialog loads
    // only once. On the first connection there is no native dialog yet:
    // componentDidLoad arms it.
    if (this.dialog) {
      this.arm();
    }
  }

  componentDidLoad(): void {
    if (Build.isBrowser) this.arm();
  }

  private componentDidRender(): void {
    this.renderedInputs = this.renderingInputs;
    const deferred = this.deferredOpen;
    if (deferred?.until !== 'render' || this.renderedInputs !== this.modalInputs()) return;
    this.deferredOpen = undefined;
    deferred.commit();
  }

  disconnectedCallback(): void {
    this.releaseModal?.();
    this.releaseModal = undefined;
    this.stopWatchingCompactViewport();
    this.disconnectInvokers?.();
    this.disconnectInvokers = undefined;
    this.backdropOpening = undefined;
    this.disarmFocusGuard();
    this.bodyObserver?.disconnect();
    this.mediaNeighbor?.remove();
    document.removeEventListener('keydown', this.handleKeyDown, { capture: true });
    const deferred = this.deferredOpen;
    this.deferredOpen = undefined;
    deferred?.cancel();
  }

  /**
   * Everything the dialog holds only while it is in the document, plus the
   * state that may have changed while it was out of it: `open` written on a
   * detached dialog, footer actions added or removed.
   */
  private arm(): void {
    document.addEventListener('keydown', this.handleKeyDown, { capture: true });
    this.syncFooterVisibility();
    this.handleOpenChange();
  }

  /**
   * Opens the dialog modally. No-op when already open. Equivalent to adding
   * the host `open` attribute.
   * When to use: call from the invoker that should receive focus again after
   * close. When NOT to use: do not call repeatedly to refresh content; update
   * slotted content directly while open.
   */
  @Method()
  show(): Promise<void> {
    return this.enqueueOpen();
  }

  /**
   * Closes the dialog and reports `method`. No-op when already closed.
   * Equivalent to removing the host `open` attribute. Footer actions never
   * close automatically; wire them to this method or an invoker command.
   * When to use: resolve footer actions, programmatic dismissals, and
   * application-controlled cancellation. When NOT to use: do not use for
   * Escape or backdrop bookkeeping; those paths set their own close reasons.
   */
  @Method()
  close(): Promise<void> {
    return this.enqueueClose('method');
  }

  @Listen('command')
  protected handleCommand(event: DialogCommandEvent): void {
    const { command, source } = event;
    if (event.target !== this.host || event.defaultPrevented || !isDialogCommand(command)) {
      return;
    }

    if (command === 'close') {
      void this.enqueueClose('command');
      return;
    }

    if (command === 'request-close') {
      this.withOpening(() => {
        this.requestCommandClose();
      });
      return;
    }

    if (
      // Check for a prior command at arrival so requests made during the
      // same presentation can still drain in order.
      this.dismissals.some(({ reason }) => reason === 'command') ||
      hasDialogAncestor(this.host, false) ||
      (source instanceof HTMLElement && hasDialogAncestor(source, true))
    ) {
      return;
    }
    void this.enqueueOpen(source instanceof HTMLElement ? source : undefined);
  }

  private nativeClosingDismissal(): Dismissal | undefined {
    return !this.opening && this.dialog?.matches(':modal') ? this.dismissals.at(-1) : undefined;
  }

  private enqueueOpen(invoker?: HTMLElement): Promise<void> {
    const reopening = this.nativeClosingDismissal();
    if (reopening) this.setHostOpen(false);
    return this.enqueueRequest(() => this.present(invoker, reopening));
  }

  private enqueueClose(reason: KiDialogCloseReason): Promise<void> {
    const close = () => {
      if (!this.acceptClose(reason)) this.setHostOpen(false);
    };
    const deferred = this.deferredOpen;
    if (deferred) {
      this.deferredOpen = undefined;
      try {
        close();
      } finally {
        deferred.cancel();
      }
      return Promise.resolve();
    }
    return this.enqueueRequest(close);
  }

  private requestCommandClose(): void {
    const dialog = this.dialog as (HTMLDialogElement & { requestClose?: () => void }) | undefined;
    if (!dialog?.open) {
      return;
    }

    const opening = this.opening;
    this.requestingCommandClose = true;
    try {
      if (typeof dialog.requestClose === 'function') {
        dialog.requestClose();
        if (!dialog.hasAttribute('open') && this.opening === opening)
          this.acceptClose('command', 'pending');
      } else if (dialog.dispatchEvent(new globalThis.Event('cancel', { cancelable: true }))) {
        if (this.opening === opening) this.acceptClose('command');
      }
    } finally {
      this.requestingCommandClose = false;
    }
  }

  private readonly setDialogRef = (dialog?: HTMLDialogElement): void => {
    this.dialog = dialog;
  };

  private readonly setBodyRef = (body?: HTMLDivElement): void => {
    this.body = body;
  };

  private readonly setFooterRef = (footer?: HTMLDivElement): void => {
    this.footer = footer;
  };

  private readonly handleCancel = (event: Event): void => {
    if (event.target !== this.dialog || this.requestingCommandClose || event.defaultPrevented) {
      return;
    }

    event.preventDefault();
    if (this.dialog.hasAttribute('data-fullscreen')) {
      this.requestFullscreenClose('escape');
    } else {
      this.withOpening(() => this.acceptClose('escape'));
    }
  };

  private readonly handleFullscreenClose = (event: MouseEvent): void => {
    event.stopPropagation();
    this.requestFullscreenClose('method');
  };

  private readonly handleConfirm = (event: MouseEvent): void => {
    event.stopPropagation();
    this.withOpening(() => this.kiConfirm.emit());
  };

  private withOpening(action: (opening: Opening) => void): void {
    const attempt = this.presentationAttempt;
    const current = this.opening;
    this.presentationQueue().run(() => {
      const opening = current ?? attempt?.opening;
      if (opening && this.opening === opening && this.dialog?.open) action(opening);
    });
  }

  private requestFullscreenClose(reason: KiDialogCloseReason): void {
    // A close listener can request a programmatic close or reopen. Those
    // are separate intents. Suppress repeated activation of this same control.
    if (this.reportingClose === this.opening && this.reportingClose) return;
    this.withOpening((opening) => {
      this.reportingClose = opening;
      try {
        if (!this.kiClose.emit({ reason, openingId: opening.id }).defaultPrevented) {
          this.acceptClose(reason);
        }
      } finally {
        this.reportingClose = undefined;
      }
    });
  }

  private acceptClose(
    reason: KiDialogCloseReason,
    nativeClose?: 'pending' | 'received',
  ): Dismissal | undefined {
    const dialog = this.dialog;
    const opening = this.opening;
    if (!dialog || !opening) return;

    // The native close event arrives later. Retire this opening and release
    // its layer before close() can return focus and run application code.
    const dismissal = { opening, reason, reported: this.reportingClose === opening };
    const detached = !this.host.isConnected;
    const willReport =
      !detached && nativeClose !== 'received' && (dialog.open || nativeClose === 'pending');
    if (willReport) this.dismissals.push(dismissal);
    this.opening = undefined;
    this.backdropOpening = undefined;
    this.disarmFocusGuard();
    this.releaseModal?.();
    this.releaseModal = undefined;
    this.setHostOpen(false);
    if (detached) dialog.removeAttribute('open');
    else if (!nativeClose && dialog.open) dialog.close();
    if (!willReport && nativeClose !== 'received') this.finishDismissal(dismissal);
    return dismissal;
  }

  private readonly handleBeforeToggle = (event: Pick<ToggleEvent, 'target' | 'newState'>): void => {
    if (event.target === this.dialog && event.newState === 'closed') {
      // A direct native close may occur during showModal()'s focus steps.
      // Capture the successful presentation before the platform closes it.
      this.confirmPresentation();
      this.acceptClose(this.requestingCommandClose ? 'command' : 'method', 'pending');
    }
  };

  private readonly handleNativeClose = (event: Event): void => {
    if (event.target !== this.dialog) return;
    const dismissal =
      this.dismissals.shift() ??
      (this.dialog.open ? undefined : this.acceptClose('method', 'received'));
    if (!dismissal) return;
    this.finishDismissal(dismissal);
    const deferred = this.deferredOpen;
    if (deferred?.until === dismissal) {
      this.deferredOpen = undefined;
      deferred.commit();
    }
  };

  private finishDismissal(dismissal: Dismissal): void {
    const { opening, reason, reported } = dismissal;

    setTimeout(() => {
      if (
        this.lastOpeningId === opening.id &&
        !this.open &&
        !this.deferredOpen &&
        this.host.isConnected
      ) {
        if (opening.invoker?.isConnected) focusThroughShadow(opening.invoker);
        else this.moveHostFallbackFocusToBody();
      }
      if (!reported) {
        this.kiClose.emit({ reason, openingId: opening.id });
      }
    }, 0);
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    const dialog = this.dialog;
    if (!this.closeOnBackdrop || !dialog || event.target !== dialog) {
      this.backdropOpening = undefined;
      return;
    }

    this.backdropOpening = isOutsideRect(
      event.clientX,
      event.clientY,
      dialog.getBoundingClientRect(),
    )
      ? this.opening
      : undefined;
  };

  private readonly handleClick = (event: MouseEvent): void => {
    const dialog = this.dialog;
    if (
      !this.closeOnBackdrop ||
      !this.opening ||
      this.backdropOpening !== this.opening ||
      !dialog ||
      event.target !== dialog
    ) {
      this.backdropOpening = undefined;
      return;
    }

    this.backdropOpening = undefined;
    if (!isOutsideRect(event.clientX, event.clientY, dialog.getBoundingClientRect())) {
      return;
    }

    this.withOpening(() => this.acceptClose('backdrop'));
  };

  private readonly handleBodySlotChange = (): void => {
    this.observeBody();
  };

  /**
   * While the body content outgrows the body region, the body is a Tab stop
   * so the native scroll keys (arrows, Page Up/Down, Space, Home/End) reach
   * the clipped content; while everything fits it adds no stop (WCAG 2.1.1,
   * ki-scroller precedent). Written straight to the element, not through a
   * render: the Tab handler re-measures and the stop has to exist before the
   * browser runs that same keystroke's focus navigation. Returns whether the
   * body is a stop right now.
   */
  private readonly syncBodyTabStop = (): boolean => {
    const body = this.body;
    if (!body) {
      return false;
    }
    const overflowing = body.scrollHeight > body.clientHeight;
    if (overflowing) {
      body.tabIndex = 0;
    } else {
      body.removeAttribute('tabindex');
    }
    return overflowing;
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const dialog = this.dialog;
    if (event.key !== 'Tab' || event.defaultPrevented || !dialog?.open) {
      return;
    }
    const top = overlayModalForPath(event.composedPath(), dialog.ownerDocument);
    if (top && dialog !== top) return;

    // Measure before the browser resolves the next stop for this keystroke.
    this.syncBodyTabStop();
    this.disarmFocusGuard();
    this.mediaNeighbor?.remove();
    this.mediaNeighbor = undefined;
    const targets = resolveFocusableTargets(dialog);
    const first = targets[0];
    const last = targets.at(-1);
    if (!first || !last) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const focused = activeElementThroughShadow(dialog.ownerDocument);
    const position = targets.findIndex((stop) => stop === focused);
    const active = targets[position];
    if (!active) return;
    const next = targets[position + (event.shiftKey ? -1 : 1)];
    const wrapping = next === undefined;
    const target = next ?? (event.shiftKey ? last : first);

    if (isNativePlayer(active)) {
      if (active.tabIndex > 0 || next instanceof HTMLAreaElement) {
        // Leave the private media controls at the same priority in their
        // own scope. The next stop may precede the player in markup.
        const exit = this.playerNeighbor(active, !event.shiftKey, Math.max(0, active.tabIndex));
        exit.addEventListener(
          'focus',
          () => {
            target.focus();
          },
          { once: true },
        );
        return;
      }
      if (wrapping) {
        // Let the browser finish the private media controls before wrapping.
        const guard = this.focusBoundary(dialog, event.shiftKey);
        if (guard) {
          guard.tabIndex = 0;
          this.armedFocusGuard = guard;
        }
        return;
      }
    }

    if (!wrapping && !(active instanceof HTMLAreaElement || target instanceof HTMLAreaElement)) {
      return;
    }
    if (isNativePlayer(target)) {
      // A real Tab reaches the private controls in the right direction.
      // The dialog edge is only a starting point for an actual wrap.
      const entry =
        wrapping && target.tabIndex <= 0
          ? this.focusBoundary(dialog, !event.shiftKey)
          : this.playerNeighbor(target, event.shiftKey, target.tabIndex > 0 ? target.tabIndex : -1);
      if (entry) {
        entry.focus({ preventScroll: true });
        return;
      }
    }
    target.focus();
    if (target === active || activeElementThroughShadow(dialog.ownerDocument) !== active) {
      event.preventDefault();
    }
  };

  private playerNeighbor(player: Element, after: boolean, tabIndex: number): HTMLSpanElement {
    const neighbor = player.ownerDocument.createElement('span');
    neighbor.dataset.focusBoundary = '';
    neighbor.slot = player.getAttribute('slot') ?? '';
    neighbor.style.position = 'absolute';
    neighbor.tabIndex = tabIndex;
    if (after) player.after(neighbor);
    else player.before(neighbor);
    this.mediaNeighbor = neighbor;
    // Keep the stop through this keystroke's default action only.
    requestAnimationFrame(() => {
      if (this.mediaNeighbor === neighbor) this.mediaNeighbor = undefined;
      neighbor.remove();
    });
    return neighbor;
  }

  private focusBoundary(dialog: HTMLDialogElement, start: boolean): HTMLElement | null {
    return dialog.querySelector<HTMLElement>(`[data-focus-boundary="${start ? 'start' : 'end'}"]`);
  }

  private disarmFocusGuard(): void {
    if (this.armedFocusGuard) this.armedFocusGuard.tabIndex = -1;
    this.armedFocusGuard = undefined;
  }

  private readonly wrapMediaFocus = (): void => {
    const { dialog, armedFocusGuard } = this;
    if (!dialog || !armedFocusGuard) return;
    const backward = armedFocusGuard.dataset.focusBoundary === 'start';
    this.disarmFocusGuard();
    const targets = resolveFocusableTargets(dialog);
    (targets.at(backward ? -1 : 0) ?? dialog).focus();
  };

  private readonly syncFooterVisibility = (): void => {
    const footer = this.footer;
    if (!footer) return;
    this.footerHasContent = Boolean(footer.querySelector('slot')?.assignedElements().length);
    footer.hidden = !this.footerHasContent && !footer.querySelector('[data-confirm]');
  };

  /**
   * Overflow observation only (the ki-scroller mechanism): while the dialog
   * is open, the body box and the slotted elements report every size change,
   * so the stop is already there for whoever reaches the dialog without
   * pressing Tab. Armed on every open (disconnectedCallback releases it, and
   * a dialog can be moved in the document) and on slot changes. Scrolling
   * stays native.
   */
  private observeBody(): void {
    const body = this.body;
    if (!body) {
      return;
    }
    this.bodyObserver ??= new ResizeObserver(this.syncBodyTabStop);
    this.bodyObserver.disconnect();
    this.bodyObserver.observe(body);
    for (const element of body.querySelector('slot')?.assignedElements({ flatten: true }) ?? []) {
      this.bodyObserver.observe(element);
    }
    this.syncBodyTabStop();
  }

  private presentationQueue(): DialogPresentationQueue {
    const doc = this.host.ownerDocument;
    let queue = modalPresentations.get(doc);
    if (!queue) {
      queue = new DialogPresentationQueue();
      modalPresentations.set(doc, queue);
    }
    return queue;
  }

  private enqueueRequest(
    request: () => void | Promise<void>,
    run = (task: () => void) => {
      this.presentationQueue().run(task);
    },
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      run(() => {
        try {
          resolve(request());
        } catch (error) {
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      });
    });
  }

  private setHostOpen(open: boolean): void {
    this.writingOpen = true;
    try {
      this.open = open;
      this.host.toggleAttribute('open', open);
    } finally {
      this.writingOpen = false;
    }
  }

  private present(invoker?: HTMLElement, reopening?: Dismissal): void | Promise<void> {
    const dialog = this.dialog;
    const modal = dialog?.matches(':modal');
    const closing =
      !this.opening && reopening && this.dismissals.includes(reopening)
        ? reopening
        : this.nativeClosingDismissal();
    if (!dialog || !this.host.isConnected || (modal && !closing)) {
      this.setHostOpen(true);
      return;
    }
    if (closing || this.renderedInputs !== this.modalInputs()) {
      // The old native dialog can still be modal inside closing beforetoggle.
      // Keep the host closed through both its completion and any new render.
      const dismissal = closing ?? reopening;
      this.setHostOpen(dismissal === undefined);
      const resume = this.presentationQueue().hold();
      return new Promise((resolve) => {
        this.deferredOpen = {
          until: closing ?? 'render',
          commit: () => {
            resolve(this.enqueueRequest(() => this.present(invoker, dismissal), resume));
          },
          cancel: () => {
            resume(() => {
              resolve();
            });
          },
        };
      });
    }

    this.setHostOpen(true);
    // Removing a modal from the document leaves a stale native open
    // attribute. Re-present it with its existing opening ID on reattachment.
    dialog.removeAttribute('open');
    this.syncFooterVisibility();
    const attempt: PresentationAttempt | undefined = this.opening ? undefined : { invoker };
    this.presentationAttempt = attempt;
    try {
      dialog.showModal();
    } finally {
      this.confirmPresentation();
      this.presentationAttempt = undefined;
      if (dialog.open && dialog.matches(':modal')) {
        this.setHostOpen(true);
        this.releaseModal?.();
        this.releaseModal = registerOverlayModal(dialog);
      } else {
        this.acceptClose('method');
        this.setHostOpen(false);
      }
    }

    const opening = this.opening;
    if (opening && this.releaseModal) this.observeBody();
    if (attempt?.opening) this.kiOpen.emit({ openingId: attempt.opening.id });
    if (opening && this.releaseModal) this.assistFocusEntry(opening);
  }

  private confirmPresentation(): void {
    const attempt = this.presentationAttempt;
    if (attempt && !attempt.opening && this.dialog?.open && this.dialog.matches(':modal')) {
      this.opening = attempt.opening = { id: ++this.lastOpeningId, invoker: attempt.invoker };
    }
  }

  private modalInputs(): string {
    return JSON.stringify([
      this.heading,
      this.description,
      this.fullscreen,
      this.compactViewport,
      this.closeLabel,
      this.confirmLabel,
    ]);
  }

  private assistFocusEntry(opening: Opening): void {
    const dialog = this.dialog;
    if (!dialog) {
      return;
    }
    const nativeEntry = activeElementThroughShadow(dialog.ownerDocument);

    // Native showModal() focuses the dialog surface when it cannot find a
    // focusable in its flat-tree traversal — which happens for slotted actions
    // whose control lives one shadow deeper (e.g. ki-button). That native
    // focus settles asynchronously, so the corrective focus is deferred to
    // win over it (FR-005 / S6: entry focus reaches the action).
    //
    // Retry across a bounded run of frames because slotted custom controls
    // can still be rendering their focus targets when the dialog opens.
    const apply = (allowInternalFallback = false): boolean => {
      if (
        !dialog.open ||
        this.opening !== opening ||
        topOverlayModal(dialog.ownerDocument) !== dialog
      ) {
        return true;
      }
      // An application or keyboard gesture may already have focused a child
      // while the default entry target was still rendering.
      const active = activeElementThroughShadow(dialog.ownerDocument);
      if (
        active &&
        active !== nativeEntry &&
        active !== dialog &&
        isWithinOverlay(active, dialog)
      ) {
        return true;
      }
      const fullscreen = dialog.hasAttribute('data-fullscreen');
      const confirm = dialog.querySelector<HTMLElement>('[data-confirm]:defined');
      const target = resolveEntryFocusTarget(this.host, dialog, fullscreen || Boolean(confirm));
      const fallback = resolveDialogFocusTarget(
        confirm ?? dialog.querySelector('button[data-close]'),
        dialog,
      );
      if (!target && fallback) {
        // Slotted custom fields may still be upgrading. Give them the entry window.
        if (allowInternalFallback) fallback.focus();
        return allowInternalFallback;
      }
      if (!target) {
        // Nested shadow controls can hold focus without appearing among the
        // dialog's light-DOM focus targets.
        if (dialog.matches(':focus-within')) return active !== dialog;
        dialog.focus();
        return false;
      }
      if (active === target) return true;
      target.focus();
      return activeElementThroughShadow(dialog.ownerDocument) === target;
    };

    if (apply()) {
      return;
    }
    let remainingFrames = 10;
    const retry = (): void => {
      remainingFrames -= 1;
      if (!apply(remainingFrames === 0) && remainingFrames > 0) {
        requestAnimationFrame(retry);
      }
    };
    requestAnimationFrame(retry);
  }

  private moveHostFallbackFocusToBody(): void {
    if (document.activeElement === this.host) {
      const hadTabindex = document.body.hasAttribute('tabindex');
      const previousTabindex = document.body.getAttribute('tabindex');
      document.body.tabIndex = -1;
      document.body.focus({ preventScroll: true });
      if (hadTabindex && previousTabindex !== null) {
        document.body.setAttribute('tabindex', previousTabindex);
      } else {
        document.body.removeAttribute('tabindex');
      }
    }
  }

  render() {
    this.renderingInputs = this.modalInputs();
    // Required by contract (catalog, typed wrappers), yet hand-written HTML can
    // still omit it: the dialog then renders unnamed instead of throwing.
    const heading = (this.heading as string | undefined)?.trim();
    const description = this.description?.trim();
    const fullscreen = usesFullscreen(this.fullscreen, this.compactViewport);
    const confirm = this.confirmLabel?.trim();
    const closeLabel = ((this.closeLabel as string | undefined) ?? '').trim();
    const confirmActions = confirm
      ? [
          h(
            CONFIRM_BUTTON_TAG,
            {
              'data-confirm': '',
              key: 'kimen-confirm',
              type: 'button',
              size: fullscreen ? 'sm' : 'md',
              variant: fullscreen ? 'ghost' : 'primary',
              onClick: this.handleConfirm,
            },
            confirm,
          ),
          <button
            key="native-confirm"
            data-confirm=""
            type="button"
            tabindex="0"
            onClick={this.handleConfirm}
          >
            {confirm}
          </button>,
        ]
      : null;
    const title = heading ? (
      <h2 part="heading" id="heading">
        {this.heading}
      </h2>
    ) : null;

    if (!Build.isBrowser && this.open) {
      return (
        <section
          part="dialog"
          data-ssr-fallback=""
          aria-labelledby={heading ? 'heading' : undefined}
        >
          {title}
          <div part="body">
            <slot />
          </div>
          <div part="footer" ref={this.setFooterRef} hidden={!this.footerHasContent}>
            <slot name="footer" />
          </div>
        </section>
      );
    }

    return (
      // Native modal <dialog> receives pointer/click events retargeted from
      // ::backdrop; keyboard behavior is the platform close request.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <dialog
        part="dialog"
        data-fullscreen={fullscreen ? '' : undefined}
        ref={this.setDialogRef}
        aria-labelledby={heading ? 'heading' : undefined}
        aria-describedby={description ? 'description' : undefined}
        onBeforeToggle={this.handleBeforeToggle}
        onCancel={this.handleCancel}
        onClose={this.handleNativeClose}
        onPointerDown={this.handlePointerDown}
        onClick={this.handleClick}
        onKeyDown={this.handleKeyDown}
      >
        <span data-focus-boundary="start" tabindex="-1" onFocus={this.wrapMediaFocus} />
        {fullscreen ? (
          <div part="header" key="fullscreen-header">
            <button
              type="button"
              tabindex="0"
              data-close=""
              aria-label={closeLabel === '' ? 'Close' : closeLabel}
              onClick={this.handleFullscreenClose}
            >
              <ki-icon name="x" size="md" />
            </button>
            {title}
            {confirmActions}
          </div>
        ) : (
          title
        )}
        <div part="body" key="body" ref={this.setBodyRef}>
          {description && <p id="description">{description}</p>}
          <slot onSlotchange={this.handleBodySlotChange} />
        </div>
        <div
          part="footer"
          key="footer"
          ref={this.setFooterRef}
          hidden={!this.footerHasContent && (fullscreen || !confirm)}
        >
          <slot name="footer" onSlotchange={this.syncFooterVisibility} />
          {!fullscreen && confirmActions}
        </div>
        <span data-focus-boundary="end" tabindex="-1" onFocus={this.wrapMediaFocus} />
      </dialog>
    );
  }
}
