import '../../../icons/list-ordered.js';
import { Component, Element, Event, type EventEmitter, h, Prop, State } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { arrayData } from '../../utils/array-data';
import type { KiPlanStepState } from '../ki-plan-step/ki-plan-step';
import { completedSteps, isStep, runningSteps } from './ki-plan.behavior';

export type KiPlanState = 'proposed' | 'running' | 'done';
export interface KiPlanStepData {
  text: string;
  state: KiPlanStepState;
  detail?: string;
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

  /** Live update pattern. {step}, {number} and {total} identify the active step. */
  @Prop() runningLabel = 'Running: {step} ({number}/{total})';

  /** Visible progress summary. {done} and {total} represent step counts. */
  @Prop() countLabel = '{done} of {total} done';

  /** Requests approval of the named plan. */
  @Event({ eventName: 'ki-plan-approve', cancelable: false })
  kiPlanApprove!: EventEmitter<{ heading: string }>;

  /** Requests changes to the named plan. */
  @Event({ eventName: 'ki-plan-edit', cancelable: false })
  kiPlanEdit!: EventEmitter<{ heading: string }>;

  /** Requests rejection of the named plan. */
  @Event({ eventName: 'ki-plan-reject', cancelable: false })
  kiPlanReject!: EventEmitter<{ heading: string }>;

  @State() private declaredSteps: KiPlanStepData[] = [];
  @State() private announcement = '';

  private observer?: MutationObserver;
  private previousRunning?: string;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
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
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
  }

  private readonly readChildren = (): void => {
    this.declaredSteps = Array.from(this.host.querySelectorAll(':scope > ki-plan-step')).map(
      (step) => ({
        text:
          step.getAttribute('text') ??
          Array.from(step.childNodes, (node) => node.textContent)
            .join('')
            .trim(),
        state: (step.getAttribute('state') as KiPlanStepState | null) ?? 'pending',
      }),
    );
  };

  private get dataSteps(): readonly unknown[] | undefined {
    if (this.steps === undefined && this.stepsJson === undefined) return undefined;
    return arrayData(this.steps, this.stepsJson);
  }

  componentDidRender(): void {
    const steps = (this.dataSteps ?? this.declaredSteps).filter(isStep);
    const text = localizer(this.host, 'ki-plan');
    const running = runningSteps(steps, text('runningLabel', this.runningLabel));
    if (this.previousRunning !== undefined && this.previousRunning !== running)
      this.announcement = running;
    this.previousRunning = running;
  }

  render() {
    const text = localizer(this.host, 'ki-plan');
    const supplied = this.dataSteps;
    const displayed = (supplied ?? this.declaredSteps).filter(isStep);
    const validProposal =
      displayed.length > 0 && displayed.length === (supplied ?? this.declaredSteps).length;
    const listRole = 'list';
    const proposed = this.state === 'proposed';
    const completed = completedSteps(displayed);
    const heading = text('heading', this.heading);
    const count = text(displayed.length === 1 ? 'countLabelOne' : 'countLabel', this.countLabel)
      .replaceAll('{done}', String(completed))
      .replaceAll('{total}', String(displayed.length));
    const actions = [
      {
        event: this.kiPlanApprove,
        label: text('approveLabel', this.approveLabel),
        variant: 'primary',
      },
      { event: this.kiPlanEdit, label: text('editLabel', this.editLabel), variant: 'secondary' },
      {
        event: this.kiPlanReject,
        label: text('rejectLabel', this.rejectLabel),
        variant: 'quaternary',
      },
    ] as const;
    return (
      <section part="card" aria-label={heading}>
        <div class="plan-heading">
          <ki-icon name="list-ordered" aria-hidden="true" />
          <strong dir="auto">{heading}</strong>
          {proposed ? (
            <ki-badge size="sm" tone="warning">
              {text('approvalLabel', this.approvalLabel)}
            </ki-badge>
          ) : (
            displayed.length > 0 && <span class="count">{count}</span>
          )}
        </div>
        {!proposed && displayed.length > 0 && (
          <ki-progress
            label={text('progressLabel', this.progressLabel)}
            value={completed}
            max={displayed.length}
          />
        )}
        <ol role={listRole} aria-label={heading} part="steps">
          {supplied ? (
            displayed.map((step, index) => (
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
        {proposed && validProposal && (
          <div part="actions">
            {actions.map(({ event, label, variant }) => (
              <ki-button
                key={variant}
                type="button"
                size="sm"
                variant={variant}
                onClick={() => event.emit({ heading: this.heading })}
              >
                {label.replaceAll('{plan}', () => heading)}
              </ki-button>
            ))}
          </div>
        )}
        <span
          class="sr-only"
          part="status"
          role="status"
          aria-label={text('updatesLabel', this.updatesLabel)}
          aria-atomic="true"
        >
          {this.announcement}
        </span>
      </section>
    );
  }
}
