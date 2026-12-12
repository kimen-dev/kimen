import '../../../icons/chevron-down.js';
import '../../../icons/sparkles.js';

import { Build, Component, Element, Event, type EventEmitter, Prop, Watch, h } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { initialDisclosureOpen } from '../../utils/ssr-disclosure';

import { formatElapsedTime } from './ki-reasoning.duration';

export type KiReasoningStatus = 'thinking' | 'done';

/** The resulting open state of the disclosure. */
export interface KiReasoningToggleDetail {
  open: boolean;
}

/**
 * A disclosure for the assistant's progress or plan, with a localized summary.
 *
 * @whenToUse present assistant-supplied steps, progress or a completed plan alongside the answer.
 * @whenNotToUse hide the answer or controls the user needs to complete a task. Use a general disclosure for unrelated content.
 * @slot - Supporting content shown when expanded, such as an ordered list of steps supplied by the application.
 * @part summary - The native disclosure control that shows the current status.
 * @part body - The slotted content area with the inline-start rule.
 */
@Component({
  tag: 'ki-reasoning',
  styleUrls: ['../../utils/disclosure-row.css', 'ki-reasoning.css'],
  // Keep the summary and status region together. Host focus goes to the native summary.
  shadow: { delegatesFocus: true },
})
export class KiReasoning {
  @Element() private readonly host!: HTMLElement;

  /** Use thinking while steps arrive and done once the assistant finishes. */
  @Prop({ reflect: true }) status: KiReasoningStatus = 'thinking';

  /** Optional elapsed milliseconds. Done displays finite, nonnegative values rounded to seconds. */
  @Prop() duration?: number;

  /** Whether the disclosure shows its steps. Native toggles update this reflected property. */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** Summary text while the assistant is thinking. */
  @Prop() thinkingLabel = 'Thinking…';

  /** Summary text when done and elapsed time is unavailable. */
  @Prop() doneLabel = 'Thought';

  /** Summary template for one elapsed second. The {seconds} placeholder receives the rounded time. */
  @Prop() singularDurationLabel = 'Thought for {seconds} second';

  /** Summary template for zero or multiple elapsed seconds. The {seconds} placeholder receives the rounded time. */
  @Prop() durationLabel = 'Thought for {seconds} seconds';

  /** Emitted after a native disclosure toggle. Setting open from the application is silent. */
  @Event({ eventName: 'ki-toggle', bubbles: true, composed: true, cancelable: false })
  kiToggle!: EventEmitter<KiReasoningToggleDetail>;

  private details?: HTMLDetailsElement;
  private previousStatus?: KiReasoningStatus;
  private summary = '';
  private announcement = '';

  @Watch('open')
  protected syncOpen(open: boolean): void {
    if (this.details && this.details.open !== open) this.details.open = open;
  }

  componentWillRender(): void {
    const text = localizer(this.host, 'ki-reasoning');
    const status = this.status === 'done' ? 'done' : 'thinking';
    this.summary =
      status === 'thinking'
        ? text('thinkingLabel', this.thinkingLabel)
        : formatElapsedTime(this.duration, {
            done: text('doneLabel', this.doneLabel),
            singular: text('singularDurationLabel', this.singularDurationLabel),
            plural: text('durationLabel', this.durationLabel),
          });

    // Keep the live region mounted. Step and duration-only updates leave its text alone.
    if (this.previousStatus !== undefined && this.previousStatus !== status) {
      this.announcement = this.summary;
    }
    this.previousStatus = status;
  }

  private readonly handleToggle = (): void => {
    // A queued native toggle after a property write sees the synchronized open value.
    if (!this.details || this.open === this.details.open) return;
    this.open = this.details.open;
    this.kiToggle.emit({ open: this.open });
  };

  private unwatchLocale: (() => void) | undefined;

  // Private: a public lifecycle method would change the frozen root signature.
  private connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const thinking = this.status !== 'done';

    return [
      <details
        {...(!Build.isBrowser && { open: this.open, 'data-ki-ssr-open': String(this.open) })}
        onToggle={this.handleToggle}
        ref={(details) => {
          // Only a new element takes the property; a later render never
          // rewrites a native toggle with a stale value.
          if (
            Build.isBrowser &&
            details instanceof HTMLDetailsElement &&
            details !== this.details
          ) {
            this.details = details;
            this.open = initialDisclosureOpen(details, this.open);
            details.open = this.open;
          }
        }}
      >
        <summary part="summary" tabIndex={0}>
          {!thinking && <ki-icon name="sparkles" size="sm" aria-hidden="true" />}
          <span class={{ 'summary-label': true, thinking }}>{this.summary}</span>
          <ki-icon class="chevron" name="chevron-down" size="sm" aria-hidden="true" />
        </summary>
        <div part="body">
          <slot />
        </div>
      </details>,
      <span class="status" role="status" aria-live="polite" aria-atomic="true">
        {this.announcement}
      </span>,
    ];
  }
}
