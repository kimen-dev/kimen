import '../../../icons/x.js';
import { Component, Element, Event, type EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import {
  AnchoredOverlay,
  resolveOverlayAnchor,
  setOverlayOpen,
} from '../../utils/anchored-overlay';
import { anchoredOverlayPosition } from '../../utils/anchored-overlay-layout';
import { focusThroughShadow } from '../../utils/shadow-focus';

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
  private overlay = new AnchoredOverlay();
  private overlayOptions = {
    position: anchoredOverlayPosition({
      placement: 'bottom',
      offset: (popup) => Number.parseFloat(getComputedStyle(popup).scrollMarginBlock) || 0,
      onPosition: (placement, inlineCenter) => {
        if (!this.panel || !this.spotlight || !this.active) return;
        this.panel.dataset.placement = placement;
        this.panel.style.setProperty('--_arrow-center', `${String(inlineCenter)}px`);
        const { top, left, width, height } = this.active.anchor.getBoundingClientRect();
        this.spotlight.style.top = `${String(top)}px`;
        this.spotlight.style.left = `${String(left)}px`;
        this.spotlight.style.inlineSize = `${String(width)}px`;
        this.spotlight.style.blockSize = `${String(height)}px`;
      },
    }),
    onDismiss: () => {
      this.reconcile();
    },
  };

  connectedCallback(): void {
    this.syncOpen();
    if (this.panel) this.componentDidRender();
  }

  componentDidRender(): void {
    if (!this.open || !this.host.isConnected) return;
    const step = this.resolved.find((candidate) => candidate.index === this.current);
    const changed =
      step && (step.index !== this.active?.index || step.anchor !== this.active.anchor);
    if (!step || !this.panel) return;
    this.active = step;
    if (changed)
      step.anchor.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    setOverlayOpen(this.spotlight, true);
    if (this.overlay.show(this.panel, step.anchor, this.overlayOptions) && changed) {
      this.panel.focus({ preventScroll: true });
    }
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
    this.overlay.hide();
    setOverlayOpen(this.spotlight, false);
    this.active = undefined;
    this.invoker = undefined;
  }

  @Watch('open')
  protected syncOpen(): void {
    this.observer?.disconnect();
    if (!this.open) {
      this.closeSurfaces();
      return;
    }
    const root = this.host.getRootNode();
    if (!(root instanceof Document || root instanceof ShadowRoot)) return;
    if (root.activeElement instanceof HTMLElement) this.invoker = root.activeElement;
    this.observer = new MutationObserver(this.reconcile);
    this.observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['id', 'hidden', 'inert', 'for', 'heading'],
    });
    this.reconcile();
  }

  @Watch('steps')
  @Watch('current')
  protected updateStep(): void {
    if (this.open) this.reconcile();
  }

  private reconcile = (): void => {
    if (!this.open) return;
    const declared =
      this.steps ??
      Array.from(this.host.querySelectorAll<HTMLElement>(':scope > ki-tour-step'), (step) => ({
        target: step.getAttribute('for') ?? '',
        heading: step.getAttribute('heading') ?? '',
        body: step.innerText.trim(),
      }));
    const resolved = declared.flatMap((step, index): ResolvedStep[] => {
      const anchor = step.target && resolveOverlayAnchor(this.host, step.target);
      return anchor &&
        !this.host.contains(anchor) &&
        step.heading &&
        !anchor.closest('[inert]') &&
        anchor.checkVisibility({ visibilityProperty: true })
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
    if (!next) this.end('unavailable');
    else if (this.current !== next.index) this.current = next.index;
  };

  private closeSurfaces(): void {
    const target = this.active?.anchor;
    this.overlay.hide();
    setOverlayOpen(this.spotlight, false);
    this.active = undefined;
    if (target instanceof HTMLElement && target.isConnected) focusThroughShadow(target);
    if (!target?.matches(':focus-within') && this.invoker?.isConnected)
      focusThroughShadow(this.invoker);
    this.invoker = undefined;
  }

  private end(reason: KiTourEndDetail['reason']): void {
    this.open = false;
    this.value = reason;
    this.tourEnd.emit({ reason, current: this.current });
  }

  private go(step: ResolvedStep): void {
    this.current = step.index;
    this.value = step.target;
    this.stepChange.emit({ current: step.index, target: step.target });
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    this.end('escape');
  };

  render() {
    const position = this.resolved.findIndex((step) => step.index === this.current);
    const step = this.resolved[position];
    const previous = this.resolved[position - 1];
    const next = this.resolved[position + 1];
    const progress = this.progressLabel
      .replace('{step}', String(position + 1))
      .replace('{total}', String(this.resolved.length));
    return (
      <div>
        <div
          part="spotlight"
          popover="manual"
          aria-hidden="true"
          ref={(element) => {
            this.spotlight = element;
          }}
        />
        {/* The dialog handles Escape from any of its descendants. */}
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
        <section
          part="panel"
          popover="manual"
          role="dialog"
          aria-labelledby="heading"
          aria-describedby="description"
          tabIndex={-1}
          onKeyDown={this.onKeyDown}
          ref={(element) => {
            this.panel = element;
          }}
        >
          <span part="arrow" aria-hidden="true" />
          <div class="content">
            <div class="step-top">
              <span part="progress" aria-hidden="true">
                {progress}
              </span>
              <ki-icon-button
                size="xs"
                variant="quaternary"
                label={this.skipLabel}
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
                label={this.indicatorLabel}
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
                  {this.backLabel}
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
                {next ? this.nextLabel : this.finishLabel}
              </ki-button>
            </div>
          </div>
        </section>
      </div>
    );
  }
}
