import '../../../icons/circle-check.js';
import '../../../icons/circle-x.js';
import '../../../icons/minus.js';
import { Component, Element, Host, h, Prop } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';

export type KiPlanStepState = 'pending' | 'todo' | 'running' | 'done' | 'failed' | 'skipped';

/**
 * One named step in a plan, with an explicit execution status and optional detail.
 * @whenToUse Compose the children of ki-plan as authored HTML.
 * @whenNotToUse Show a workflow navigation destination or the step of a form wizard.
 * @slot - Step text, used when the text property is empty.
 * @part step - The step row.
 * @part status - Assistive text naming the step state.
 * @part detail - The optional secondary text.
 */
@Component({ tag: 'ki-plan-step', styleUrl: 'ki-plan-step.css', shadow: true })
export class KiPlanStep {
  @Element() private readonly host!: HTMLElement;
  /**
   * Step text. Authored HTML may also provide it in the default slot.
   * @catalogRequired
   */
  @Prop({ reflect: true }) text?: string;

  /** Step execution state. Todo is an alias of pending. */
  @Prop({ reflect: true }) state: KiPlanStepState = 'pending';

  /** Secondary step information. */
  @Prop() detail?: string;

  /** Localized pending status. */
  @Prop() pendingLabel = 'To do';

  /** Localized active status. */
  @Prop() runningLabel = 'Running';

  /** Localized completed status. */
  @Prop() doneLabel = 'Done';

  /** Localized failed status. */
  @Prop() failedLabel = 'Failed';

  /** Localized skipped status. */
  @Prop() skippedLabel = 'Skipped';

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
    const text = localizer(this.host, 'ki-plan-step');
    const pending = text('pendingLabel', this.pendingLabel);
    const running = text('runningLabel', this.runningLabel);
    const labels: Record<string, string> = {
      pending,
      todo: pending,
      running,
      done: text('doneLabel', this.doneLabel),
      failed: text('failedLabel', this.failedLabel),
      skipped: text('skippedLabel', this.skippedLabel),
    };
    return (
      <Host role={this.host.parentElement?.matches('ol, ki-plan') ? 'listitem' : undefined}>
        <div part="step">
          <span class="marker" aria-hidden="true">
            {this.state === 'running' ? (
              <ki-spinner size="sm" label={running} />
            ) : this.state === 'done' ? (
              <ki-icon name="circle-check" />
            ) : this.state === 'failed' ? (
              <ki-icon name="circle-x" />
            ) : this.state === 'skipped' ? (
              <ki-icon name="minus" />
            ) : (
              <span class="pending" />
            )}
          </span>
          <div class="content">
            <span part="status" class="sr-only">
              {labels[this.state] ?? pending}
            </span>
            <span class="text" dir="auto">
              {this.text ?? <slot />}
            </span>
            {this.detail && (
              <div part="detail" dir="auto">
                {this.detail}
              </div>
            )}
          </div>
        </div>
      </Host>
    );
  }
}
