import { Component, Element, Event, type EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { languageOf } from '../../utils/format-locale';
import { getLocale } from '../../utils/locale-registry';

import '../../../icons/chevron-down.js';
import '../../../icons/wrench.js';
import { isServer } from '../../utils/is-server';

import {
  canRetryToolCall,
  toolCallExpanded,
  toolStatusTones,
  visibleStatus,
} from './ki-tool-call.behavior';
import { formatToolCallDuration } from './ki-tool-call.duration';

type KiToolCallStatus = KiToolCall['status'];

/**
 * A disclosure for one assistant tool call, with a status and optional payloads.
 *
 * @whenToUse show which tool ran, its state and duration, and let the reader
 * inspect the supplied input, output or error. Use a conversation log for status updates.
 * @whenNotToUse collecting approval, running or configuring tools. Pair with a
 * separate confirmation control for an approval decision.
 * @slot input - Arguments supplied to the tool. Use ki-code-block for structured text.
 * @slot output - Result returned by the tool. Use ki-code-block for structured text.
 * @slot error - A failure message or a consumer-owned retry control, visible on failed calls.
 * @part disclosure - Surface around the call.
 * @part summary - Disclosure control or passive status row.
 * @part name - Monospaced tool identifier.
 * @part status - Badge that contains the status text and completed duration.
 * @part body - Content disclosed by opening the call.
 * @part input - Input section with its caption and payload.
 * @part output - Output section with its caption and payload.
 * @part payload - Surface for the input and output content.
 * @part error - Error section for failed calls.
 * @part retry - Opt-in action button for failed calls.
 */
@Component({
  tag: 'ki-tool-call',
  styleUrls: ['../../utils/disclosure-row.css', 'ki-tool-call.css'],
  shadow: true,
})
export class KiToolCall {
  @Element() private host!: HTMLElement;

  /** Tool identifier, such as search_docs, displayed in monospace. */
  @Prop() name!: string;

  /** Optional human-readable label displayed beside the identifier. */
  @Prop({ attribute: 'title', reflect: true }) toolTitle?: string;

  /** Lifecycle status. Unknown values display Pending. */
  @Prop() status: 'pending' | 'running' | 'done' | 'failed' | 'approval' = 'pending';

  /**
   * Non-negative elapsed time in milliseconds. Displayed only for Done.
   * @minimum 0
   */
  @Prop() duration?: number;

  /**
   * Override the disclosure state. Without an override, failed calls are open
   * and other calls are closed. Set open="false" for an explicit collapse.
   * Using the summary sets the property to the reader's choice.
   */
  @Prop({ mutable: true }) open: boolean | undefined;

  /** Show a static status row when there is no eligible payload or Retry action. Defaults to false. */
  @Prop() passive?: boolean = false;

  /** Language tag used to format the completed duration. Omit it to follow the page language. */
  @Prop() locale?: string;

  /** Offer the built-in Retry button when the call fails. */
  @Prop() retryable = false;

  /** Status text for a call waiting to run. */
  @Prop() pendingLabel = 'Pending';

  /** Status text for a call in progress. */
  @Prop() runningLabel = 'Running';

  /** Status text for a successful call. */
  @Prop() doneLabel = 'Done';

  /** Status text for a failed call. */
  @Prop() failedLabel = 'Failed';

  /** Status text for a call waiting on an approval decision. */
  @Prop() approvalLabel = 'Needs approval';

  /** Caption for the input slot. */
  @Prop() inputLabel = 'Input';

  /** Caption for the output slot. */
  @Prop() outputLabel = 'Output';

  /** Caption for the error slot. */
  @Prop() errorLabel = 'Error';

  /** Visible and accessible label for the built-in retry control. */
  @Prop() retryLabel = 'Retry';

  /** Once per status transition after initialization. Append one entry to the conversation log. */
  @Event({ eventName: 'ki-tool-status-change', bubbles: true, composed: true, cancelable: false })
  kiToolStatusChange!: EventEmitter<{ name: string; status: string; label: string }>;

  /** A request to retry this tool call. Bind a declared surface action to handle it. */
  @Event({ eventName: 'ki-tool-retry', bubbles: true, composed: true, cancelable: false })
  kiToolRetry!: EventEmitter<{ name: string }>;

  /** Reports the resulting open state after reader activation. Host writes and automatic expansion are silent. */
  @Event({ eventName: 'ki-tool-toggle', bubbles: true, composed: true, cancelable: false })
  kiToolToggle!: EventEmitter<{ open: boolean }>;

  @State() private populatedSlots = new Set<string>();
  private details: HTMLDetailsElement | undefined;
  private summaryActivation:
    | { click: Event; details: HTMLDetailsElement; syncOnCancel: boolean }
    | undefined;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    if (isServer) {
      this.populatedSlots = new Set(
        Array.from(this.host.children, (child) => child.getAttribute('slot') ?? ''),
      );
      return;
    }
    this.reconcileSlots();
  }

  @Watch('open')
  protected openChanged(): void {
    // A host override supersedes the earlier reader choice after it is reported.
    this.finishSummaryActivation(false);
    this.syncExpansion();
  }

  private syncExpansion(): void {
    const expanded = this.expanded;
    if (this.details && this.details.open !== expanded) this.details.open = expanded;
  }

  @Watch('status')
  protected statusChanged(value: KiToolCallStatus, previous: KiToolCallStatus): void {
    this.finishSummaryActivation();
    const status = visibleStatus(value);
    const previousStatus = visibleStatus(previous);
    if (this.open === undefined && (status === 'failed') !== (previousStatus === 'failed')) {
      if (this.summaryActivation) this.summaryActivation.syncOnCancel = true;
      else this.syncExpansion();
    }
    if (status !== previousStatus) {
      this.kiToolStatusChange.emit({ name: this.name, status, label: this.labelFor(status) });
    }
  }

  private get expanded(): boolean {
    return toolCallExpanded(this.open, this.status);
  }

  private labelFor(status: KiToolCallStatus): string {
    const text = localizer(this.host, 'ki-tool-call');
    const labels = {
      pending: text('pendingLabel', this.pendingLabel),
      running: text('runningLabel', this.runningLabel),
      done: text('doneLabel', this.doneLabel),
      failed: text('failedLabel', this.failedLabel),
      approval: text('approvalLabel', this.approvalLabel),
    };
    return labels[status];
  }

  private readonly connectDetails = (element?: HTMLElement): void => {
    const details = element instanceof HTMLDetailsElement ? element : undefined;
    if (details === this.details) return;
    this.finishSummaryActivation();
    this.details = details;
    this.syncExpansion();
  };

  private readonly focusSummary = (element?: HTMLElement): void => {
    element?.focus({ preventScroll: true });
  };

  private readonly activateSummary = (click: Event): void => {
    // Settle a previous click before the next default action can change the DOM again.
    this.finishSummaryActivation();
    const details = this.details;
    if (!details || click.defaultPrevented) return;
    this.summaryActivation = { click, details, syncOnCancel: false };
    // The native default action runs after ancestor listeners have had a chance to cancel.
    window.setTimeout(() => {
      this.finishSummaryActivation();
    }, 0);
  };

  private finishSummaryActivation(applyChoice = true): void {
    const activation = this.summaryActivation;
    if (!activation || activation.click.eventPhase !== activation.click.NONE) return;
    this.summaryActivation = undefined;

    if (activation.click.defaultPrevented) {
      if (applyChoice && activation.syncOnCancel) this.syncExpansion();
      return;
    }

    const { open } = activation.details;
    if (applyChoice) this.open = open;
    this.kiToolToggle.emit({ open });
  }

  private readonly syncSlot = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    if (slot.getRootNode() === this.host.shadowRoot) this.reconcileSlots();
  };

  private reconcileSlots(): void {
    const occupied = new Set<string>();
    for (const slot of this.host.shadowRoot?.querySelectorAll('slot') ?? []) {
      if (slot.assignedElements().length > 0) occupied.add(slot.name);
    }
    if (
      occupied.size !== this.populatedSlots.size ||
      [...occupied].some((name) => !this.populatedSlots.has(name))
    ) {
      this.populatedSlots = occupied;
    }
  }

  private readonly requestRetry = (): void => {
    if (canRetryToolCall(this.status, this.retryable)) this.kiToolRetry.emit({ name: this.name });
  };

  private renderPayload(name: 'input' | 'output', label: string) {
    return (
      <div key={name} part={name} hidden={!this.populatedSlots.has(name)}>
        <div class="caption">{label}</div>
        <div part="payload">
          <slot name={name} onSlotchange={this.syncSlot} />
        </div>
      </div>
    );
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const text = localizer(this.host, 'ki-tool-call');
    const status = visibleStatus(this.status);
    const label = this.labelFor(status);
    const page = getLocale();
    const language = this.locale ?? languageOf(this.host, page !== undefined) ?? page ?? 'en';
    const elapsed = status === 'done' ? formatToolCallDuration(this.duration, language) : undefined;
    const showError = status === 'failed' && this.populatedSlots.has('error');
    const showRetry = canRetryToolCall(status, this.retryable);
    const hasPayload = this.populatedSlots.has('input') || this.populatedSlots.has('output');
    const hasContent = hasPayload || showError || showRetry;
    const interactive = !this.passive || hasContent;
    const Surface = interactive ? 'details' : 'div';
    const Summary = interactive ? 'summary' : 'div';
    const preserveFocus = interactive
      ? this.host.shadowRoot?.activeElement?.matches('div[part="summary"]')
      : this.details?.matches(':focus-within');
    const summaryProps = interactive
      ? { tabindex: '0', onClick: this.activateSummary }
      : { tabindex: '-1' };
    return (
      <Surface
        key="disclosure"
        part="disclosure"
        {...(isServer && interactive && { open: this.expanded })}
        ref={this.connectDetails}
      >
        <Summary
          key="summary"
          part="summary"
          {...summaryProps}
          {...(preserveFocus && { ref: this.focusSummary })}
        >
          <ki-icon key="wrench" class="glyph" name="wrench" />
          <span key="identity" class="identity">
            {this.toolTitle && <bdi>{this.toolTitle}</bdi>}
            {this.toolTitle && ' '}
            <code part="name">
              <bdi>{this.name}</bdi>
            </code>
          </span>{' '}
          <span key="state" class="state">
            {status === 'running' && <ki-spinner size="sm" label="" aria-hidden="true" />}
            <ki-badge part="status" size="sm" tone={toolStatusTones[status]}>
              {elapsed ? [label, elapsed].join(' · ') : label}
            </ki-badge>
          </span>
          {interactive && <ki-icon key="chevron" class="glyph chevron" name="chevron-down" />}
        </Summary>
        <div key="body" part="body" hidden={!hasContent}>
          {this.renderPayload('input', text('inputLabel', this.inputLabel))}
          {this.renderPayload('output', text('outputLabel', this.outputLabel))}
          <div key="error" part="error" hidden={!showError}>
            <div class="caption">{text('errorLabel', this.errorLabel)}</div>
            <slot name="error" onSlotchange={this.syncSlot} />
          </div>
          {showRetry && (
            <button key="retry" part="retry" type="button" tabindex="0" onClick={this.requestRetry}>
              {text('retryLabel', this.retryLabel)}
            </button>
          )}
        </div>
      </Surface>
    );
  }
}
