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
import { nextDialogTransition } from './ki-dialog.presentation';
import type { DialogPhase } from './ki-dialog.presentation';

// Optional composition: direct consumers can register the Kimen button
// separately. A native action covers single-element imports.
const CONFIRM_BUTTON_TAG = ['ki', 'button'].join('-');
const renderOwners = new WeakMap<Document, KiDialog>();

/** Close reason reported by `ki-close`. */
export type KiDialogCloseReason = 'method' | 'escape' | 'backdrop' | 'command';

/** Event payload for `ki-close`. */
export interface KiDialogCloseDetail {
  /** Dismissal path: programmatic, Escape, opt-in backdrop, or an invoker command. The fullscreen close button uses `method`. */
  reason: KiDialogCloseReason;
  /** ID supplied by the dialog for this opening. Optional for authored legacy events. */
  openingId?: number;
  /** A fullscreen dismissal request or a finished dismissal. Present on web dialog events. */
  phase?: 'request' | 'completion';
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
  revision: number;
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
   * Requested modal state. Set it or call `show()` to open; clear it or
   * call `close()` to close. An in-progress presentation settles before the
   * dialog applies the latest request. The host attribute mirrors the request.
   * A user dismissal clears it when the dialog finishes closing.
   * When to use: bind application state to the dialog's modal lifecycle.
   * When NOT to use: do not manipulate the presentation directly.
   *
   * @default false
   */
  @Prop({ reflect: true, mutable: true })
  get open(): boolean {
    return this.desiredOpen;
  }
  set open(value: boolean) {
    if (this.reflectingOpen) return;

    this.requestOpen(value);
  }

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
   * Use `detail.phase` to distinguish a fullscreen dismissal request from a
   * completion. Compare its opening ID with the one from `ki-open` before
   * updating the active decision.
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
  private actual: DialogPhase = 'closed';
  private desiredOpen = false;
  private revision = 0;
  private reflectingOpen = false;
  private dispatchingLifecycle = false;
  private invoker: HTMLElement | undefined;
  private closeReason: KiDialogCloseReason = 'method';
  private requestingFullscreenClose = false;
  private dismissal: Dismissal | undefined;
  private exiting: Dismissal | undefined;
  private scheduled = false;
  private waitingFor: KiDialog | undefined;
  private settlement: { promise: Promise<void>; resolve: () => void } | undefined;
  private requestingCommandClose = false;
  private dialog: HTMLDialogElement | undefined;
  private releaseModal: (() => void) | undefined;
  private body: HTMLDivElement | undefined;
  private footer: HTMLDivElement | undefined;
  private bodyObserver?: ResizeObserver;
  private backdropOpening: Opening | undefined;
  private renderingInputs = '';
  private renderedInputs = '';
  private disconnectInvokers: (() => void) | undefined;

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
    this.scheduleReconciliation();
  }

  disconnectedCallback(): void {
    this.releaseModal?.();
    this.releaseModal = undefined;
    this.stopWatchingCompactViewport();
    this.disconnectInvokers?.();
    this.disconnectInvokers = undefined;
    this.backdropOpening = undefined;
    this.bodyObserver?.disconnect();
    document.removeEventListener('keydown', this.handleKeyDown, { capture: true });
    if (this.actual === 'closing' && !this.dialog?.open && this.dismissal) {
      this.finishDismissal(this.dismissal);
    }
    this.scheduleReconciliation();
  }

  /**
   * Everything the dialog holds only while it is in the document, plus the
   * state that may have changed while it was out of it: `open` written on a
   * detached dialog, footer actions added or removed.
   */
  private arm(): void {
    document.addEventListener('keydown', this.handleKeyDown, { capture: true });
    this.syncFooterVisibility();
    this.scheduleReconciliation();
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
    this.requestOpen(true);
    return this.whenSettled();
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
    this.requestOpen(false);
    return this.whenSettled();
  }

  @Listen('command')
  protected handleCommand(event: DialogCommandEvent): void {
    const { command, source } = event;
    if (event.target !== this.host || event.defaultPrevented || !isDialogCommand(command)) {
      return;
    }

    if (command === 'close') {
      this.requestOpen(false, 'command');
      return;
    }

    if (command === 'request-close') {
      this.withOpening(() => {
        this.requestCommandClose();
      });
      return;
    }

    if (
      hasDialogAncestor(this.host, false) ||
      (source instanceof HTMLElement && hasDialogAncestor(source, true))
    ) {
      return;
    }
    this.requestOpen(true, 'method', source instanceof HTMLElement ? source : undefined);
  }

  private requestOpen(
    open: boolean,
    reason: KiDialogCloseReason = 'method',
    invoker?: HTMLElement,
  ): void {
    this.desiredOpen = open;
    this.revision++;
    this.invoker = invoker;
    this.closeReason = reason;
    this.reflectOpen();
    this.handleOpenChange();
  }

  protected handleOpenChange(): void {
    this.scheduleReconciliation();
  }

  private requestCommandClose(): void {
    const dialog = this.dialog as (HTMLDialogElement & { requestClose?: () => void }) | undefined;
    if (!dialog?.open) {
      return;
    }

    this.requestingCommandClose = true;
    try {
      if (typeof dialog.requestClose === 'function') {
        dialog.requestClose();
        if (!dialog.hasAttribute('open') && !this.dismissal) {
          this.beginDismissal('command', { nativeAlreadyClosing: true });
        }
      } else if (dialog.dispatchEvent(new globalThis.Event('cancel', { cancelable: true }))) {
        this.beginDismissal('command');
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
      this.withOpening(() => {
        this.beginDismissal('escape');
      });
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

  private emitLifecycle<T>(event: EventEmitter<T>, detail: T): CustomEvent<T> {
    this.dispatchingLifecycle = true;
    try {
      return event.emit(detail);
    } finally {
      this.dispatchingLifecycle = false;
    }
  }

  private withOpening(action: (opening: Opening) => void): void {
    const attempt = this.presentationAttempt;
    const opening = this.opening;
    const run = () => {
      const confirmed = opening ?? attempt?.opening;
      if (
        confirmed &&
        this.opening === confirmed &&
        this.actual === 'open' &&
        this.desiredOpen &&
        this.dialog?.open
      ) {
        action(confirmed);
      }
    };
    if (attempt || this.dispatchingLifecycle) queueMicrotask(run);
    else run();
  }

  private requestFullscreenClose(reason: KiDialogCloseReason): void {
    if (this.requestingFullscreenClose) return;
    this.withOpening((opening) => {
      this.requestingFullscreenClose = true;
      const revision = this.revision;
      try {
        const accepted = !this.emitLifecycle(this.kiClose, {
          reason,
          openingId: opening.id,
          phase: 'request',
        }).defaultPrevented;
        if (accepted) this.beginDismissal(reason, { reported: true, revision });
      } finally {
        this.requestingFullscreenClose = false;
      }
    });
  }

  private beginDismissal(
    reason: KiDialogCloseReason,
    { nativeAlreadyClosing = false, reported = false, revision = this.revision } = {},
  ): void {
    const dialog = this.dialog;
    const opening = this.opening;
    if (!dialog || !opening) return;

    const dismissal = { opening, reason, reported, revision };
    this.dismissal = dismissal;
    this.actual = 'closing';
    this.opening = undefined;
    this.backdropOpening = undefined;
    this.releaseModal?.();
    this.releaseModal = undefined;
    if (!this.host.isConnected) {
      dialog.removeAttribute('open');
      this.finishDismissal(dismissal);
    } else if (!nativeAlreadyClosing) {
      if (dialog.open) dialog.close();
      else this.finishDismissal(dismissal);
    }
  }

  private readonly handleBeforeToggle = (event: Pick<ToggleEvent, 'target' | 'newState'>): void => {
    if (event.target !== this.dialog || event.newState !== 'closed' || this.dismissal) return;

    // Autofocus can close the native panel before showModal() returns.
    this.confirmPresentation();
    if (!this.opening) return;
    this.beginDismissal(this.requestingCommandClose ? 'command' : 'method', {
      nativeAlreadyClosing: true,
    });
  };

  private readonly handleNativeClose = (event: Event): void => {
    if (event.target !== this.dialog || this.dialog.open) return;
    if (!this.dismissal && this.opening) {
      this.beginDismissal('method', { nativeAlreadyClosing: true });
    }
    const dismissal = this.dismissal;
    if (!dismissal || this.exiting === dismissal) return;

    const transitions = this.dialog
      .getAnimations()
      .filter(
        (motion) =>
          motion instanceof CSSTransition &&
          ['display', 'opacity', 'overlay'].includes(motion.transitionProperty),
      );
    if (!transitions.length) {
      this.finishDismissal(dismissal);
      return;
    }
    this.exiting = dismissal;
    void Promise.allSettled(transitions.map((motion) => motion.finished)).then(() => {
      if (this.dismissal === dismissal) this.finishDismissal(dismissal);
    });
  };

  private finishDismissal({ opening, reason, reported, revision }: Dismissal): void {
    this.dismissal = undefined;
    this.exiting = undefined;
    this.actual = 'closed';
    // A newer instruction may already be asking for a successor.
    if (revision === this.revision) this.open = false;
    if (!this.desiredOpen && this.host.isConnected) {
      if (opening.invoker?.isConnected) focusThroughShadow(opening.invoker);
      else this.moveHostFallbackFocusToBody();
    }
    if (!reported)
      this.emitLifecycle(this.kiClose, { reason, openingId: opening.id, phase: 'completion' });
    this.scheduleReconciliation();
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

    this.withOpening(() => {
      this.beginDismissal('backdrop');
    });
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
    const targets = resolveFocusableTargets(dialog);
    if (!targets.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const active = activeElementThroughShadow(dialog.ownerDocument);
    const edgeIndex = event.shiftKey ? 0 : targets.length - 1;
    const edge = targets[edgeIndex];
    const opposite = targets.at(event.shiftKey ? -1 : 0);
    if (!active || !edge || !opposite) return;
    const activeIndex = targets.findIndex((target) => target === active);
    if (activeIndex >= 0 ? activeIndex !== edgeIndex : !isWithinOverlay(edge, active)) return;

    if (isNativePlayer(edge) && active === edge) {
      // The browser retargets every private media control to the player. Keep
      // its default navigation and catch only the step out of the media scope.
      const boundary = dialog.querySelector<HTMLElement>(
        `[data-media-wrap="${event.shiftKey ? 'start' : 'end'}"]`,
      );
      if (!boundary) return;
      boundary.tabIndex = event.shiftKey ? 1 : 0;
      requestAnimationFrame(() => {
        boundary.tabIndex = -1;
      });
      return;
    }

    event.preventDefault();
    opposite.focus();
  };

  private readonly handleMediaWrap = (event: FocusEvent): void => {
    const boundary = event.currentTarget as HTMLElement;
    boundary.tabIndex = -1;
    const dialog = this.dialog;
    if (!dialog?.open) return;
    const opposite = resolveFocusableTargets(dialog).at(
      boundary.dataset.mediaWrap === 'start' ? -1 : 0,
    );
    (opposite ?? dialog).focus();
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

  private scheduleReconciliation(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    queueMicrotask(() => {
      this.scheduled = false;
      this.reconcile();
    });
  }

  private whenSettled(): Promise<void> {
    if (!this.settlement) {
      let resolve!: () => void;
      const promise = new Promise<void>((complete) => {
        resolve = complete;
      });
      this.settlement = { promise, resolve };
    }
    return this.settlement.promise;
  }

  private releaseSettlement(): void {
    const document = this.host.ownerDocument;
    if (renderOwners.get(document) === this) renderOwners.delete(document);
    const settlement = this.settlement;
    this.settlement = undefined;
    settlement?.resolve();
  }

  private reflectOpen(): void {
    this.reflectingOpen = true;
    try {
      this.host.toggleAttribute('open', this.desiredOpen);
    } finally {
      this.reflectingOpen = false;
    }
  }

  private reconcile(): void {
    const dialog = this.dialog;
    const transition = nextDialogTransition(
      this.actual,
      this.desiredOpen,
      this.dispatchingLifecycle,
    );
    if (this.dispatchingLifecycle || this.actual === 'opening' || this.actual === 'closing') return;
    if (transition === 'closing') {
      this.beginDismissal(this.closeReason);
      return;
    }

    // Moving a modal out of the document removes its top-layer entry.
    const reattaching = this.actual === 'open' && !dialog?.matches(':modal');
    if (!dialog || !this.host.isConnected || (!transition && !reattaching)) {
      this.releaseSettlement();
      return;
    }

    const document = this.host.ownerDocument;
    const rendering = renderOwners.get(document);
    if (rendering && rendering !== this) {
      if (this.waitingFor !== rendering) {
        this.waitingFor = rendering;
        void rendering.whenSettled().then(() => {
          this.waitingFor = undefined;
          this.scheduleReconciliation();
        });
      }
      return;
    }
    if (this.renderedInputs !== this.modalInputs()) {
      // Retain the document's current render barrier, not its open requests.
      renderOwners.set(document, this);
      return;
    }

    this.present(dialog);
    this.scheduleReconciliation();
  }

  private present(dialog: HTMLDialogElement): void {
    const revision = this.revision;
    this.actual = 'opening';
    dialog.removeAttribute('open');
    this.syncFooterVisibility();
    const attempt: PresentationAttempt | undefined = this.opening
      ? undefined
      : { invoker: this.invoker };
    this.presentationAttempt = attempt;
    try {
      dialog.showModal();
    } finally {
      this.confirmPresentation();
      this.presentationAttempt = undefined;
      if (dialog.open && dialog.matches(':modal')) {
        this.actual = 'open';
        this.releaseModal?.();
        this.releaseModal = registerOverlayModal(dialog);
      } else if (!this.dismissal) {
        this.actual = 'closed';
        this.opening = undefined;
        // A veto discards this attempt. A newer instruction still gets a turn.
        if (this.revision === revision) this.open = false;
      }
    }

    const opening = this.opening;
    if (opening && this.releaseModal) this.observeBody();
    if (attempt?.opening) this.emitLifecycle(this.kiOpen, { openingId: attempt.opening.id });
    if (opening && this.desiredOpen && this.releaseModal) this.assistFocusEntry(opening);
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
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events -- The native dialog handles Escape. Tab is handled at document capture.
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
      >
        <span data-media-wrap="start" tabindex="-1" onFocus={this.handleMediaWrap} />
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
        <span data-media-wrap="end" tabindex="-1" onFocus={this.handleMediaWrap} />
      </dialog>
    );
  }
}
