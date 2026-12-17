import '../../../icons/x.js';
import {
  Build,
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import {
  AnchoredOverlay,
  resolveOverlayAnchor,
  setOverlayOpen,
} from '../../utils/anchored-overlay';
import { isWithinOverlay, overlayParent, topOverlayModal } from '../../utils/overlay-dismissal';
import { anchoredOverlayPosition } from '../../utils/anchored-overlay-layout';
import { activeElementThroughShadow, focusThroughShadow } from '../../utils/shadow-focus';

export interface KiTourEntry {
  /** Literal ID of the element this step explains. */
  target: string;
  /** Visible heading and accessible name of the step. */
  heading: string;
  /** Plain text instructions. */
  body: string;
}

export interface KiTourStepChangeDetail {
  /** Zero-based index in the authored sequence. */
  current: number;
  /** ID of the newly highlighted target. */
  target: string;
}

export interface KiTourEndDetail {
  /** User action or loss of the last available target. */
  reason: 'finish' | 'skip' | 'escape' | 'unavailable';
  /** Last zero-based index in the authored sequence. */
  current: number;
}

interface ResolvedStep extends KiTourEntry {
  index: number;
  anchor: Element;
}

interface AnchorSample {
  anchor: Element;
  bounds: DOMRectReadOnly;
}

const STARTUP_WAIT_MS = 1000;

/**
 * A non-modal tour of features anchored to controls on the page.
 *
 * @whenToUse Introduce a short sequence of features in place.
 * @whenNotToUse Required decisions or help people need on every visit.
 * @slot - ki-tour-step declarations when the steps property is omitted.
 * @part panel - Non-modal step popover.
 * @part spotlight - Focus ring drawn around the active target.
 * @part arrow - Pointer toward the active target.
 * @part heading - Heading of the current step.
 * @part body - Instructions for the current step.
 * @part progress - Step indicator and progress label.
 * @part actions - Navigation and completion actions.
 * @catalogAction ki-tour-end
 */
@Component({ tag: 'ki-tour', styleUrl: 'ki-tour.css', shadow: true })
export class KiTour {
  @Element() private host!: HTMLElement;

  /** Application-provided steps. Omit to use direct ki-tour-step children. */
  @Prop({ attribute: null }) steps?: readonly KiTourEntry[];

  /** Whether the tour is active. Opening with no available target ends it. */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** Current zero-based index in the authored steps. */
  @Prop({ mutable: true, reflect: true }) current = 0;

  /** Label for the previous-step action. */
  @Prop() backLabel = 'Back';

  /** Label for the next-step action. */
  @Prop() nextLabel = 'Next';

  /** Label for the final-step action. */
  @Prop() finishLabel = 'Finish';

  /** Accessible name of the skip button. */
  @Prop() skipLabel = 'Skip tour';

  /** Visible step count. The component replaces {step} and {total}. */
  @Prop() progressLabel = 'Step {step} of {total}';

  /** Accessible name of the progress graphic. */
  @Prop() indicatorLabel = 'Tour progress';

  /** ID selected by the last navigation, or the reason the tour last ended. */
  @Prop({ mutable: true }) value = '';

  /** Reports a successful user navigation to another target. */
  @Event({ eventName: 'ki-step-change', composed: true, bubbles: true, cancelable: false })
  stepChange!: EventEmitter<KiTourStepChangeDetail>;

  /** Reports completion, dismissal, or loss of the targets. Can fire without a gesture. */
  @Event({ eventName: 'ki-tour-end', composed: true, bubbles: true, cancelable: false })
  tourEnd!: EventEmitter<KiTourEndDetail>;

  @State() private resolved: ResolvedStep[] = [];
  private observer: MutationObserver | undefined;
  private panel: HTMLElement | undefined;
  private spotlight: HTMLElement | undefined;
  private invoker: HTMLElement | undefined;
  private active: ResolvedStep | undefined;
  private frame: number | undefined;
  private intersection: IntersectionObserver | undefined;
  private clipped = new Set<Element>();
  private overlay = new AnchoredOverlay();
  private overlayOptions = {
    position: anchoredOverlayPosition({
      placement: 'bottom',
      externalFrames: true,
      offset: (popup) => Number.parseFloat(getComputedStyle(popup).scrollMarginBlock) || 0,
      viewportInset: (popup) =>
        Number.parseFloat(getComputedStyle(popup).scrollMarginInlineStart) || 0,
      onPosition: (placement, inlineCenter, _blockCenter, { top, left, width, height }) => {
        if (!this.panel || !this.spotlight || !this.active) return;
        this.panel.dataset.placement = placement;
        this.panel.style.setProperty('--_arrow-center', `${String(inlineCenter)}px`);
        this.spotlight.style.top = `${String(top)}px`;
        this.spotlight.style.left = `${String(left)}px`;
        this.spotlight.style.inlineSize = `${String(width)}px`;
        this.spotlight.style.blockSize = `${String(height)}px`;
      },
    }),
    escape: true,
    onDismiss: (reason: string) => {
      if (reason === 'escape') this.end('escape');
      else this.reconcile();
    },
  };

  private initiallyOpen: boolean | undefined;
  private focusOnStep = false;
  private startupDeadline = 0;
  private startupTimer = 0;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.initiallyOpen ??= this.open;
    if (this.panel) this.syncSurfaces();
  }

  componentWillLoad(): void {
    if (!Build.isBrowser) return;
    this.focusOnStep = this.open && this.initiallyOpen === false;
    if (this.open && this.initiallyOpen) this.startupDeadline = performance.now() + STARTUP_WAIT_MS;
    this.syncSurfaces();
  }

  componentDidRender(): void {
    if (Build.isBrowser) this.showStep();
  }

  private activeModal(): Element | null {
    const doc = this.host.ownerDocument;
    for (let node = activeElementThroughShadow(doc); node; node = overlayParent(node)) {
      if (node.matches(':modal')) return node;
    }
    return topOverlayModal(doc) ?? doc.querySelector(':modal');
  }

  private showStep(): void {
    const { panel } = this;
    if (!this.open || !panel?.isConnected) return;
    const step = this.resolved.find((candidate) => candidate.index === this.current);
    const modal = this.activeModal();
    if (
      !step ||
      (modal && (!isWithinOverlay(panel, modal) || !isWithinOverlay(step.anchor, modal)))
    ) {
      this.hideSurfaces();
      return;
    }
    const changed = step.index !== this.active?.index || step.anchor !== this.active.anchor;
    if (!changed) {
      this.consumeFocus(panel);
      return;
    }
    const focusWithin = panel.matches(':focus-within');
    step.anchor.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    this.active = step;
    setOverlayOpen(this.spotlight, true);
    if (!this.overlay.show(panel, step.anchor, this.overlayOptions)) {
      this.hideSurfaces();
      return;
    }
    this.watchClipping(step.anchor);
    this.focusOnStep ||= focusWithin;
    this.consumeFocus(panel);
  }

  private readonly preserveDetachedStepFocus = (): void => {
    if (
      this.open &&
      this.active?.anchor.isConnected === false &&
      this.panel?.matches(':focus-within')
    )
      this.focusOnStep = true;
  };

  private consumeFocus(panel: HTMLElement): void {
    if (this.focusOnStep && panel.matches(':popover-open')) {
      this.focusOnStep = false;
      panel.focus({ preventScroll: true });
    }
  }

  private watchClipping(anchor: Element): void {
    this.intersection?.disconnect();
    this.intersection = new IntersectionObserver(([entry]) => {
      if (!entry || this.active?.anchor !== anchor || this.active.index !== this.current) return;
      if (entry.isIntersecting && entry.intersectionRect.width && entry.intersectionRect.height)
        return;
      this.clipped.add(anchor);
      this.reconcile();
    });
    this.intersection.observe(anchor);
  }

  private canTrack(): boolean {
    return this.open && this.host.isConnected;
  }

  private readonly trackStep = (): void => {
    this.frame = undefined;
    if (!this.canTrack()) return;
    const active = this.active;
    const anchor = active?.anchor;
    const sample = anchor && { anchor, bounds: anchor.getBoundingClientRect() };
    if (this.startupTimer || (sample && !this.available(sample.anchor, sample.bounds)))
      this.reconcile(sample);
    this.showStep();
    if (!this.canTrack()) return;
    // A step transition already positioned the overlay after scrolling.
    if (sample && active === this.active) this.overlay.sample(sample.bounds);
    this.frame ??= this.host.ownerDocument.defaultView?.requestAnimationFrame(this.trackStep);
  };

  private stopTracking(): void {
    this.pauseStartup();
    if (this.frame !== undefined)
      this.host.ownerDocument.defaultView?.cancelAnimationFrame(this.frame);
    this.frame = undefined;
    this.clipped.clear();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.stopTracking();
    this.hideSurfaces();
    this.invoker = undefined;
  }

  @Watch('open')
  protected syncOpen(): void {
    this.focusOnStep = this.open;
    this.syncSurfaces();
  }

  private syncSurfaces(): void {
    if (!Build.isBrowser) return;
    this.observer?.disconnect();
    if (!this.open) {
      this.startupDeadline = 0;
      this.stopTracking();
      this.closeSurfaces();
      return;
    }
    const root = this.host.getRootNode();
    if (!(root instanceof Document || root instanceof ShadowRoot)) return;
    if (this.startupDeadline && !this.startupTimer) {
      const remaining = this.startupDeadline - performance.now();
      if (remaining <= 0) {
        this.end('unavailable');
        return;
      }
      this.startupTimer = window.setTimeout(() => {
        this.end('unavailable');
      }, remaining);
    }
    const activeElement = activeElementThroughShadow(this.host.ownerDocument);
    if (activeElement instanceof HTMLElement) this.invoker = activeElement;
    this.observer = new MutationObserver(() => {
      this.reconcile();
    });
    this.observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['id', 'hidden', 'inert', 'for', 'heading'],
    });
    this.reconcile();
    if (this.canTrack()) {
      this.frame ??= this.host.ownerDocument.defaultView?.requestAnimationFrame(this.trackStep);
    }
  }

  @Watch('steps')
  @Watch('current')
  protected updateStep(): void {
    if (this.open) this.reconcile();
  }

  private available(anchor: Element, bounds?: DOMRectReadOnly): boolean {
    if (
      !anchor.isConnected ||
      this.clipped.has(anchor) ||
      !anchor.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    )
      return false;
    for (let ancestor: Element | null = anchor; ancestor; ancestor = overlayParent(ancestor)) {
      if (ancestor.hasAttribute('inert')) return false;
    }
    const { width, height } = bounds ?? anchor.getBoundingClientRect();
    return width > 0 && height > 0;
  }

  private declaredSteps(): readonly KiTourEntry[] {
    return (
      this.steps ??
      Array.from(this.host.querySelectorAll<HTMLElement>(':scope > ki-tour-step'), (step) => ({
        target: step.getAttribute('for') ?? '',
        heading: step.getAttribute('heading') ?? '',
        body: step.innerText.trim(),
      }))
    );
  }

  private reconcile = (sample?: AnchorSample): void => {
    if (!this.open) return;
    const declared = this.declaredSteps();
    const resolved = declared.flatMap((step, index): ResolvedStep[] => {
      const anchor = step.target && resolveOverlayAnchor(this.host, step.target);
      return anchor &&
        !this.host.contains(anchor) &&
        step.heading &&
        this.available(anchor, sample?.anchor === anchor ? sample.bounds : undefined)
        ? [{ ...step, index, anchor }]
        : [];
    });
    const missing =
      resolved.length !== this.resolved.length ||
      resolved.some((step, index) => {
        const previous = this.resolved[index];
        return (
          previous?.index !== step.index ||
          previous.anchor !== step.anchor ||
          previous.heading !== step.heading ||
          previous.body !== step.body
        );
      });
    if (missing) this.resolved = resolved;
    const next = resolved.find((step) => step.index >= this.current) ?? resolved.at(-1);
    if (!next) {
      if (!this.startupTimer) this.end('unavailable');
      return;
    }
    this.startupDeadline = 0;
    this.pauseStartup();
    if (this.current !== next.index) {
      this.focusOnStep ||= this.panel?.matches(':focus-within') === true;
      this.current = next.index;
    }
  };

  private pauseStartup(): void {
    if (!this.startupTimer) return;
    window.clearTimeout(this.startupTimer);
    this.startupTimer = 0;
  }

  private hideSurfaces(): void {
    this.intersection?.disconnect();
    this.intersection = undefined;
    this.overlay.hide();
    setOverlayOpen(this.spotlight, false);
    this.active = undefined;
  }

  private closeSurfaces(): void {
    const target = this.active?.anchor;
    const restoreFocus = this.panel?.matches(':focus-within');
    this.hideSurfaces();
    if (restoreFocus) {
      if (target instanceof HTMLElement && target.isConnected) focusThroughShadow(target);
      if (!target?.matches(':focus-within') && this.invoker?.isConnected)
        focusThroughShadow(this.invoker);
    }
    this.invoker = undefined;
  }

  private end(reason: KiTourEndDetail['reason']): void {
    this.open = false;
    this.value = reason;
    this.tourEnd.emit({ reason, current: this.current });
  }

  private go(step: ResolvedStep): void {
    this.focusOnStep = true;
    this.current = step.index;
    this.value = step.target;
    this.stepChange.emit({ current: step.index, target: step.target });
  }

  render() {
    const text = localizer(this.host, 'ki-tour');
    if (!Build.isBrowser && this.open) {
      const steps = this.declaredSteps();
      const step = steps[this.current] ?? steps[0];
      if (step) {
        return (
          <section
            part="panel"
            role="dialog"
            aria-labelledby="heading"
            aria-describedby="description"
          >
            <div class="content">
              <h2 part="heading" id="heading">
                {step.heading}
              </h2>
              <p part="body" id="description">
                {step.body}
              </p>
            </div>
          </section>
        );
      }
    }
    const position = this.resolved.findIndex((step) => step.index === this.current);
    const step = this.resolved[position];
    const previous = this.resolved[position - 1];
    const next = this.resolved[position + 1];
    const progress = text('progressLabel', this.progressLabel)
      .replace('{step}', String(position + 1))
      .replace('{total}', String(this.resolved.length));
    return (
      <div>
        <div hidden>
          <slot />
        </div>
        <div
          part="spotlight"
          popover="manual"
          aria-hidden="true"
          ref={(element) => {
            this.spotlight = element;
          }}
        />
        <section
          part="panel"
          popover="manual"
          role="dialog"
          aria-labelledby="heading"
          aria-describedby="description progress"
          tabIndex={-1}
          ref={(element) => {
            this.panel = element;
            element?.addEventListener('beforetoggle', this.preserveDetachedStepFocus);
          }}
        >
          <span part="arrow" aria-hidden="true" />
          <div class="content">
            <div class="step-top">
              <span part="progress" id="progress">
                {progress}
              </span>
              <ki-icon-button
                size="xs"
                variant="quaternary"
                label={text('skipLabel', this.skipLabel)}
                onClick={() => {
                  this.end('skip');
                }}
              >
                <ki-icon name="x" />
              </ki-icon-button>
            </div>
            <h2 part="heading" id="heading">
              {step?.heading}
            </h2>
            <p part="body" id="description">
              {step?.body}
            </p>
            <div part="actions">
              <ki-indicator
                label={text('indicatorLabel', this.indicatorLabel)}
                aria-hidden={this.resolved.length > 20 ? 'true' : undefined}
                count={this.resolved.length}
                current={position + 1}
              />
              {previous && (
                <ki-button
                  type="button"
                  size="sm"
                  variant="quaternary"
                  onClick={() => {
                    this.go(previous);
                  }}
                >
                  {text('backLabel', this.backLabel)}
                </ki-button>
              )}
              <ki-button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => {
                  if (next) this.go(next);
                  else this.end('finish');
                }}
              >
                {next ? text('nextLabel', this.nextLabel) : text('finishLabel', this.finishLabel)}
              </ki-button>
            </div>
          </div>
        </section>
      </div>
    );
  }
}
