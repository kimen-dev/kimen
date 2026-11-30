import '../../../icons/list-ordered.js';
import { Component, Element, Event, type EventEmitter, h, Prop, State } from '@stencil/core';
import { arrayData } from '../../utils/array-data';
import type { KiPlanStepState } from '../ki-plan-step/ki-plan-step';

export type KiPlanState = 'proposed' | 'running' | 'done';
export type KiPlanAction = 'approve' | 'edit' | 'reject';
export interface KiPlanStepData {
  text: string;
  state: KiPlanStepState;
  detail?: string;
}

function isStep(value: unknown): value is KiPlanStepData {
  return (
    !!value &&
    typeof value === 'object' &&
    'text' in value &&
    typeof value.text === 'string' &&
    'state' in value &&
    typeof value.state === 'string' &&
    (!('detail' in value) || value.detail === undefined || typeof value.detail === 'string')
  );
}

/**
 * An ordered plan with step progress, polite updates and proposal actions.
 * @whenToUse Show planned and active assistant work and optionally ask for approval.
 * @whenNotToUse Expose private reasoning, a single tool call, or navigation through a wizard.
 * @slot - Ordered ki-plan-step children. The steps property takes precedence.
 * @part card - The plan enclosure.
 * @part steps - Ordered list of planned work.
 * @part actions - Proposal controls.
 * @part status - Polite announcement of running steps.
 * @catalogAction ki-plan-action
 */
@Component({ tag: 'ki-plan', styleUrl: 'ki-plan.css', shadow: true })
export class KiPlan {
  @Element() private readonly host!: HTMLElement;

  /** Visible and accessible plan name. */
  @Prop() heading = 'Plan';

  /** Proposed plans show the decision controls. */
  @Prop() state: KiPlanState = 'running';

  /** Steps to render in order. When omitted, supply ki-plan-step children. */
  @Prop({ attribute: null }) steps?: readonly KiPlanStepData[];

  /** JSON array of ordered steps for HTML and declarative surfaces. */
  @Prop({ attribute: 'steps' }) stepsJson?: string;

  /** Name of the progress indicator. */
  @Prop() progressLabel = 'Plan progress';

  /** Text shown when the plan needs approval. */
  @Prop() approvalLabel = 'Needs approval';

  /** Approve control. {plan} is replaced with the plan name when present. */
  @Prop() approveLabel = 'Approve {plan}';

  /** Edit control. {plan} is replaced with the plan name when present. */
  @Prop() editLabel = 'Edit {plan}';

  /** Reject control. {plan} is replaced with the plan name when present. */
  @Prop() rejectLabel = 'Reject {plan}';

  /** Accessible name of the live status. */
  @Prop() updatesLabel = 'Plan updates';

  /** Live update pattern. {step} is replaced with the active step text. */
  @Prop() runningLabel = 'Running: {step}';

  /** Visible progress summary. {done} and {total} represent step counts. */
  @Prop() countLabel = '{done} of {total} done';

  /** Requests an approval, edit or rejection of the proposed plan. */
  @Event({ eventName: 'ki-plan-action', cancelable: false })
  kiPlanAction!: EventEmitter<{ action: KiPlanAction; heading: string }>;

  @State() private children: KiPlanStepData[] = [];
  @State() private announcement = '';

  private observer?: MutationObserver;
  private previousRunning?: string;

  connectedCallback(): void {
    this.observer = new MutationObserver(this.readChildren);
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['text', 'state'],
    });
    this.readChildren();
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
  }

  private readonly readChildren = (): void => {
    this.children = Array.from(this.host.querySelectorAll(':scope > ki-plan-step')).map((step) => ({
      text:
        step.getAttribute('text') ??
        Array.from(step.childNodes, (node) => node.textContent)
          .join('')
          .trim(),
      state: (step.getAttribute('state') as KiPlanStepState | null) ?? 'pending',
    }));
  };

  private get dataSteps(): KiPlanStepData[] | undefined {
    if (this.steps === undefined && this.stepsJson === undefined) return undefined;
    return arrayData(this.steps, this.stepsJson).filter(isStep);
  }

  componentDidRender(): void {
    const running = (this.dataSteps ?? this.children)
      .filter((step) => step.state === 'running')
      .map((step) => this.runningLabel.replaceAll('{step}', () => step.text))
      .join(' ');
    if (this.previousRunning !== undefined && this.previousRunning !== running)
      this.announcement = running;
    this.previousRunning = running;
  }

  render() {
    const steps = this.dataSteps;
    const displayed = steps ?? this.children;
    const listRole = 'list';
    const proposed = this.state === 'proposed';
    const completed = displayed.filter((step) => step.state === 'done').length;
    const count = this.countLabel
      .replaceAll('{done}', String(completed))
      .replaceAll('{total}', String(displayed.length));
    const actions = [
      { action: 'approve', label: this.approveLabel, variant: 'primary' },
      { action: 'edit', label: this.editLabel, variant: 'secondary' },
      { action: 'reject', label: this.rejectLabel, variant: 'quaternary' },
    ] as const;
    return (
      <section part="card" aria-label={this.heading}>
        <header>
          <ki-icon name="list-ordered" aria-hidden="true" />
          <strong dir="auto">{this.heading}</strong>
          {proposed ? (
            <ki-badge size="sm" tone="warning">
              {this.approvalLabel}
            </ki-badge>
          ) : (
            displayed.length > 0 && <span class="count">{count}</span>
          )}
        </header>
        {!proposed && displayed.length > 0 && (
          <ki-progress label={this.progressLabel} value={completed} max={displayed.length} />
        )}
        <ol role={listRole} aria-label={this.heading} part="steps">
          {steps ? (
            steps.map((step, index) => (
              <ki-plan-step
                key={index}
                text={step.text}
                state={step.state}
                {...(step.detail === undefined ? {} : { detail: step.detail })}
              />
            ))
          ) : (
            <slot />
          )}
        </ol>
        {proposed && (
          <div part="actions">
            {actions.map(({ action, label, variant }) => (
              <ki-button
                key={action}
                type="button"
                size="sm"
                variant={variant}
                onClick={() => this.kiPlanAction.emit({ action, heading: this.heading })}
              >
                {label.replaceAll('{plan}', () => this.heading)}
              </ki-button>
            ))}
          </div>
        )}
        <span
          class="sr-only"
          part="status"
          role="status"
          aria-label={this.updatesLabel}
          aria-atomic="true"
        >
          {this.announcement}
        </span>
      </section>
    );
  }
}
